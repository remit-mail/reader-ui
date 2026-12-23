import { threadDetailOperationsListThreadMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { messageBulkOperationsDeleteMessages } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import {
	type MovedMessage,
	useBulkRun,
} from "../components/mail/BulkRunProvider";
import { useDeleteConfirm } from "../components/mail/DeleteConfirmProvider";
import { useRoleAppointmentPrompt } from "../components/mail/RoleAppointmentPromptProvider";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { isFolderRoleRefusal } from "../components/ui/folder-role-refusal";
import {
	isPlacementRefusal,
	placementRefusalBanner,
} from "../components/ui/placement-refusal";
import { refusedDeleteBanner } from "../lib/bulk-action-copy";
import {
	type BulkActionTarget,
	deleteBody,
	runChunkedMutation,
} from "../lib/bulk-actions";
import { deleteExpunges, deleteOutcomeFor, markErased } from "../lib/format";
import { invalidateSidebar } from "../lib/sidebar";
import {
	cancelThreadListQueries,
	EVERY_THREAD_LISTING,
	invalidateThreadListQueries,
	patchThreadListQueries,
	restoreThreadListQueries,
	snapshotThreadListQueries,
	type ThreadMessagesData,
	type ThreadMutationContext,
	threadListCacheKeys,
} from "../lib/thread-list-cache";
import { readTrashByAccount } from "./useArchiveMailbox";

/**
 * How a list hands its rows over to be deleted, each with the folder it was in.
 * `eraseConfirmed` says its own dialog already asked about erasing them, so they
 * are not asked about again.
 */
export type OnDeleteMessages = (
	targets: BulkActionTarget[],
	eraseConfirmed?: boolean,
) => void;

interface UseDeleteMessagesOptions {
	mailboxId: string;
	threadId?: string;
	/**
	 * Called once the optimistic removal has been applied. Use this to
	 * navigate away from a now-empty thread (e.g. clear `selectedMessageId`)
	 * before the server response arrives.
	 */
	onAfterOptimisticRemove?: (messageIds: string[]) => void;
}

/**
 * Pure helper: drop the messages in `messageIds` from a single page's items.
 *
 * Exported so the optimistic-removal math can be exercised without rendering
 * React. Other identity is preserved — only items whose `messageId` is in
 * the set are removed.
 */
export const removeMessagesFromItems = (
	items: RemitImapThreadMessageResponse[],
	messageIds: Set<string>,
): RemitImapThreadMessageResponse[] =>
	items.filter((item) => !messageIds.has(item.messageId));

export const useDeleteMessages = ({
	mailboxId,
	threadId,
	onAfterOptimisticRemove,
}: UseDeleteMessagesOptions) => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const { startMailAction, offerUndo } = useBulkRun();
	const { requestAppointment } = useRoleAppointmentPrompt();
	const { confirmDelete } = useDeleteConfirm();

	// The refused chunk is not what the user asked for. The whole selection is
	// held here so the appointment's confirm replays all of it (#887).
	const selectionRef = useRef<BulkActionTarget[]>([]);
	const runRef = useRef<(targets: BulkActionTarget[]) => Promise<void>>(
		async () => {},
	);

	const { mutateAsync, isPending } = useMutation({
		mutationFn: async (targets: BulkActionTarget[]) =>
			(
				await messageBulkOperationsDeleteMessages({
					body: deleteBody(
						targets.map((target) => target.id),
						targets[0],
					),
					throwOnError: true,
				})
			).data,
		onMutate: async (variables): Promise<ThreadMutationContext> => {
			const messageIds = new Set(variables.map((target) => target.id));

			const threadMessagesPrefix = threadId
				? threadDetailOperationsListThreadMessagesQueryKey({
						path: { threadId },
					})
				: [];
			// Every mailbox the deleted messages live in, plus the unified
			// cross-account listing that backs the unified inbox — deleting from it
			// has to remove the row there too, not only from the per-mailbox lists
			// (#140, part of #149).
			const listPrefixes = threadListCacheKeys(
				variables.map((target) => target.mailboxId),
			);

			await Promise.all([
				queryClient.cancelQueries({ queryKey: threadMessagesPrefix }),
				cancelThreadListQueries(queryClient, listPrefixes),
			]);

			const previousThreadMessages = threadId
				? queryClient
						.getQueriesData<ThreadMessagesData>({
							queryKey: threadMessagesPrefix,
						})
						.filter(
							(entry): entry is [readonly unknown[], ThreadMessagesData] =>
								entry[1] !== undefined,
						)
						.map(([queryKey, data]) => ({ queryKey, data }))
				: [];

			const previousThreadsList = snapshotThreadListQueries(
				queryClient,
				listPrefixes,
			);

			if (threadId) {
				queryClient.setQueriesData<ThreadMessagesData>(
					{ queryKey: threadMessagesPrefix },
					(old) => {
						if (!old) return old;
						return {
							...old,
							items: removeMessagesFromItems(old.items, messageIds),
						};
					},
				);
			}

			patchThreadListQueries(queryClient, listPrefixes, (items) =>
				removeMessagesFromItems(items, messageIds),
			);

			onAfterOptimisticRemove?.(Array.from(messageIds));

			return {
				threadMessagesPrefix,
				listPrefixes,
				previousThreadMessages,
				previousThreadsList,
			};
		},
		// A batch that partly applied answers 200 with a non-zero `failureCount`:
		// the rows whose placement changed under it were never claimed
		// (imap-mutations R3). `onSettled` invalidates, so those rows come back on
		// their own — this is what stops them coming back unexplained, which is
		// the dead-button failure wearing a different face (#1229).
		onSuccess: (data, vars) => {
			const refused = data?.failureCount ?? 0;
			if (refused === 0) return;
			pushError(
				refusedDeleteBanner(
					refused,
					vars.length,
					vars.some((target) => target.permanent),
				),
			);
		},
		onError: (err, vars, context) => {
			if (context) {
				for (const entry of context.previousThreadMessages) {
					queryClient.setQueryData(entry.queryKey, entry.data);
				}
				restoreThreadListQueries(queryClient, context.previousThreadsList);
			}
			// A provenance refusal is answered by the prompt, not by a banner: the
			// generic banner is suppressed for this one error, and every other
			// failure keeps today's.
			const refusal = isFolderRoleRefusal(err);
			if (refusal) {
				const replay = selectionRef.current;
				requestAppointment({
					accountId: refusal.accountId,
					role: refusal.role,
					reason: refusal.reason,
					action: { kind: "delete", count: replay.length },
					onAppointed: () => runRef.current(replay),
				});
				return;
			}
			const count = vars.length;
			const placement = isPlacementRefusal(err);
			if (placement) {
				pushError(placementRefusalBanner(placement, count, "delete"));
				return;
			}
			pushError({
				title:
					count > 1
						? `Couldn't delete ${count} messages`
						: "Couldn't delete this message",
				detail: formatErrorDetail(err),
				error: err,
			});
		},
		onSettled: (data, _err, _vars, context) => {
			if (!context) return;
			if (data && data.failureCount > 0) {
				invalidateThreadListQueries(queryClient, EVERY_THREAD_LISTING);
				return;
			}
			if (threadId) {
				queryClient.invalidateQueries({
					queryKey: context.threadMessagesPrefix,
				});
			}
			invalidateThreadListQueries(queryClient, context.listPrefixes);
		},
	});

	const runSelection = useCallback(
		async (targets: BulkActionTarget[]): Promise<void> => {
			const mailAction = startMailAction();
			const trashByAccount = readTrashByAccount(queryClient);
			const byId = new Map(targets.map((target) => [target.id, target]));
			const originals: MovedMessage[] = [];
			await runChunkedMutation(targets, async (ids) => {
				const chunk = ids.map((id) => {
					const target = byId.get(id);
					if (!target) throw new Error("Missing original delete target");
					return target;
				});
				const data = await mutateAsync(chunk);
				if (data.failureCount > 0) return;
				for (const target of chunk) {
					const trash = trashByAccount.get(target.accountId)?.mailboxId;
					// Without the folder the mail went to, an undo could take it out of
					// one it was moved to later.
					if (!trash || target.permanent || target.mailboxId === trash)
						continue;
					originals.push({
						id: target.id,
						originalMailboxId: target.mailboxId,
						mailboxId: trash,
					});
				}
			});
			void invalidateSidebar(queryClient);
			offerUndo(
				"Moved to Trash",
				{ kind: "move", targets: originals },
				mailboxId,
				mailAction,
			);
		},
		[mutateAsync, queryClient, startMailAction, offerUndo, mailboxId],
	);

	useEffect(() => {
		runRef.current = runSelection;
	}, [runSelection]);

	const send = useCallback(
		(targets: BulkActionTarget[]) => {
			selectionRef.current = targets;
			void runSelection(targets);
		},
		[runSelection],
	);

	const deleteMessages = useCallback(
		(targets: BulkActionTarget[], eraseConfirmed = false) => {
			if (targets.length === 0) return;
			if (eraseConfirmed) {
				send(markErased(targets, readTrashByAccount(queryClient)));
				return;
			}
			// A swipe only ever moves mail to Trash. The server leaves a row alone that
			// is there already, or in another folder by now, so there is nothing to ask.
			if (targets.every(({ permanent }) => permanent === false)) {
				send(targets);
				return;
			}
			const trashByAccount = readTrashByAccount(queryClient);
			// A conversation can hold a message from another folder that is already in
			// Trash. That is where this delete sends mail, so it stays there.
			const rows = targets.filter(
				(target) =>
					target.mailboxId === mailboxId ||
					target.mailboxId !== trashByAccount.get(target.accountId)?.mailboxId,
			);
			if (rows.length === 0) {
				pushError({ severity: "info", title: "Already in Trash" });
				invalidateThreadListQueries(
					queryClient,
					threadListCacheKeys([mailboxId]),
				);
				return;
			}
			const outcome = deleteOutcomeFor({
				targets: rows,
				trashByAccount,
				hasAppointments: true,
				isError: false,
			});
			if (!deleteExpunges(outcome)) {
				send(rows);
				return;
			}
			confirmDelete({
				targets: rows,
				count: rows.length,
				onConfirm: () =>
					send(markErased(rows, readTrashByAccount(queryClient))),
			});
		},
		[send, queryClient, mailboxId, pushError, confirmDelete],
	);

	return { deleteMessages, isPending };
};
