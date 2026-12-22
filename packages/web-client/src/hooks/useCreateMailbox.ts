import { mailboxOperationsCreateMailboxMutation } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { mailboxDetailOperationsGetMailbox } from "@remit/api-http-client/sdk.gen.ts";
import { mailboxLeafName } from "@remit/data-ports/mailbox-name";
import type { FolderTreeNode } from "@remit/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { waitForMailboxSynced } from "../lib/mailbox-sync-wait";
import {
	composeFolderPath,
	type FolderTarget,
	validateNewFolderName,
} from "../lib/new-folder";
import { invalidateSidebar } from "../lib/sidebar";
import { useAccountFolders } from "./useSidebar";

/**
 * Creates a mailbox for an account and refreshes the folder list on success.
 * The backend creates the row with a pending sync status and queues the IMAP
 * create.
 *
 * `createFolder` is the seam for dependent writes: a folder created so a filter
 * can move mail into it, or so a move can land mail there. It takes a leaf name,
 * validates it against the account's current folders with the same IMAP-aware
 * rules the settings form uses (non-empty, no hierarchy delimiter, no collision —
 * INBOX case-insensitive), and rejects with the human-readable reason before any
 * request. It then WAITS for the mail server to confirm the folder before
 * resolving — a folder is not a valid target until it exists on the server, and
 * binding a filter or a move to a still-pending row races the folder into
 * existence and cannot report a create that fails. It resolves with the confirmed
 * folder (carrying the path the server normalized to), rejects with a distinct
 * message when the create fails or never confirms, and the kit surfaces that
 * render either the "Creating folder…" wait or the failure inline.
 *
 * Retry is a resume, not a re-create: a create that timed out or failed leaves
 * the row already made, so pressing "Create folder" again calls `createFolder`
 * with the same name — which resumes the wait on the mailboxId it already made
 * rather than re-validating (the pending row would collide as "already exists")
 * and re-POSTing. The mailboxId is carried per-name until the folder confirms.
 *
 * `createFolder` takes an `AbortSignal` the surface aborts on unmount/cancel/
 * close, so a folder that confirms after the surface is gone resolves nothing.
 *
 * `createFolderIn` is the same seam for a folder made inside another one: the
 * parent is named by its provider path, and the name is joined to it with that
 * parent's own hierarchy delimiter. `createFolder` is it with no parent.
 *
 * `mutation` is exposed for callers that drive their own form state and want the
 * optimistic, non-waiting create.
 */
export function useCreateMailbox(accountId: string | undefined) {
	const queryClient = useQueryClient();

	// Held by surfaces that are mounted before a selection has named an account —
	// the selection wizard sits beside every list — so the folder list is only
	// asked for once there is an account to ask about.
	const { folders } = useAccountFolders(accountId);

	const mutation = useMutation({
		...mailboxOperationsCreateMailboxMutation(),
		onSuccess: () => {
			void invalidateSidebar(queryClient);
		},
	});

	// fullPath -> mailboxId for a folder created but not yet confirmed, so a retry
	// resumes the wait on it instead of re-creating. Cleared once it confirms.
	const pendingByPath = useRef(new Map<string, string>());

	const createFolderIn = useCallback(
		async (
			name: string,
			parentPath: string,
			signal?: AbortSignal,
		): Promise<FolderTreeNode> => {
			if (!accountId) {
				throw new Error(
					"No account to create the folder in. Pick messages from a single account first.",
				);
			}
			const parentMailbox = parentPath
				? folders.find((folder) => folder.fullPath === parentPath)
				: undefined;
			if (parentPath && !parentMailbox) {
				throw new Error(
					`Couldn't find the folder "${parentPath}" to create this one inside.`,
				);
			}
			const parent: FolderTarget | undefined = parentMailbox
				? {
						fullPath: parentMailbox.fullPath,
						hierarchyDelimiter: parentMailbox.hierarchyDelimiter,
					}
				: undefined;
			const fullPath = composeFolderPath(name, parent);
			let mailboxId = pendingByPath.current.get(fullPath);
			if (!mailboxId) {
				const delimiter =
					parent?.hierarchyDelimiter ?? folders[0]?.hierarchyDelimiter ?? "/";
				const problem = validateNewFolderName({
					name,
					delimiter,
					parent,
					existingPaths: folders.map((folder) => folder.fullPath),
				});
				if (problem) throw new Error(problem);
				const mailbox = await mutation.mutateAsync({
					path: { accountId },
					body: { fullPath, namespaceType: "personal" },
				});
				mailboxId = mailbox.mailboxId;
				pendingByPath.current.set(fullPath, mailboxId);
			}
			const path = { accountId, mailboxId };
			const confirmed = await waitForMailboxSynced({
				signal,
				fetchMailbox: async () => {
					const { data } = await mailboxDetailOperationsGetMailbox({
						path,
						throwOnError: true,
					});
					return data;
				},
			}).finally(() => invalidateSidebar(queryClient));
			pendingByPath.current.delete(fullPath);
			return {
				id: confirmed.mailboxId,
				label: mailboxLeafName(confirmed),
				path: confirmed.fullPath,
			};
		},
		[mutation, accountId, folders, queryClient],
	);

	const createFolder = useCallback(
		(name: string, signal?: AbortSignal): Promise<FolderTreeNode> =>
			createFolderIn(name, "", signal),
		[createFolderIn],
	);

	return { createFolder, createFolderIn, mutation };
}
