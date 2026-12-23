import { threadDetailOperationsListThreadMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useDeleteConfirm } from "../components/mail/DeleteConfirmProvider";
import { useRoleAppointmentPrompt } from "../components/mail/RoleAppointmentPromptProvider";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { isFolderRoleRefusal } from "../components/ui/folder-role-refusal";
import {
	isPlacementRefusal,
	placementRefusalBanner,
} from "../components/ui/placement-refusal";
import { refusedDeleteBanner, unconfirmedTitle } from "../lib/bulk-action-copy";
import {
	asRetry,
	type BulkActionTarget,
	runChunkedMutation,
} from "../lib/bulk-actions";
import { sendDelete } from "../lib/delete-call";
import { mayHaveHappened } from "../lib/error-classifier";
import {
	deleteExpunges,
	deleteOutcomeFor,
	formatNumber,
	markErased,
} from "../lib/format";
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
	const { requestAppointment } = useRoleAppointmentPrompt();
	const { confirmDelete } = useDeleteConfirm();

	const { mutateAsync, isPending } = useMutation({
		mutationFn: (targets: BulkActionTarget[]) =>
			sendDelete(
				queryClient,
				targets.map((target) => target.id),
				targets[0],
			),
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
		onError: (_err, _vars, context) => {
			if (!context) return;
			for (const entry of context.previousThreadMessages) {
				queryClient.setQueryData(entry.queryKey, entry.data);
			}
			restoreThreadListQueries(queryClient, context.previousThreadsList);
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

	const send = useCallback(
		async function send(targets: BulkActionTarget[]): Promise<void> {
			const byId = new Map(targets.map((target) => [target.id, target]));
			const rowsOf = (ids: string[]) =>
				ids.map((id) => {
					const target = byId.get(id);
					if (!target) throw new Error("Missing original delete target");
					return target;
				});
			/** Names all the run didn't reach, not only the call that failed. */
			const reportFailure = (error: unknown, left: BulkActionTarget[]) => {
				// A provenance refusal is answered by the prompt, not by a banner: the
				// generic banner is suppressed for this one error, and every other
				// failure keeps today's. The refused chunk is not what the user asked
				// for, so the appointment's confirm replays the whole selection (#887).
				const refusal = isFolderRoleRefusal(error);
				if (refusal) {
					requestAppointment({
						accountId: refusal.accountId,
						role: refusal.role,
						reason: refusal.reason,
						action: { kind: "delete", count: targets.length },
						onAppointed: () => send(targets),
					});
					return;
				}
				const placement = isPlacementRefusal(error);
				if (placement) {
					pushError(placementRefusalBanner(placement, left.length, "delete"));
					return;
				}
				pushError({
					title: mayHaveHappened(error)
						? unconfirmedTitle("delete", left.length)
						: left.length > 1
							? `Couldn't delete ${formatNumber(left.length)} messages`
							: "Couldn't delete this message",
					detail: formatErrorDetail(error),
					error,
					target: left.map((target) => target.id).join(","),
					onRetry: () => void send(left.map(asRetry)),
				});
			};

			let refused = 0;
			// A run stops at its first failed call. Calls go per folder once
			// `permanent` is set, so each folder has its own run.
			const folderOf = ({ permanent, mailboxId }: BulkActionTarget) =>
				permanent === undefined ? undefined : mailboxId;
			for (const folder of new Set(targets.map(folderOf))) {
				const outcome = await runChunkedMutation(
					targets.filter((target) => folderOf(target) === folder),
					(ids) => mutateAsync(rowsOf(ids)),
				);
				refused += outcome.refused;
				if (outcome.error !== undefined)
					reportFailure(outcome.error, rowsOf(outcome.failedIds));
			}
			// Rows whose placement changed under the delete were never claimed
			// (imap-mutations R3). `onSettled` brings them back, and this says why, so
			// the button doesn't look dead (#1229).
			if (refused > 0)
				pushError(
					refusedDeleteBanner(
						refused,
						targets.length,
						targets.some((target) => target.permanent),
						targets.some((target) => target.isRetry),
					),
				);
			void invalidateSidebar(queryClient);
		},
		[mutateAsync, pushError, queryClient, requestAppointment],
	);

	const deleteMessages = useCallback(
		(targets: BulkActionTarget[], eraseConfirmed = false) => {
			if (targets.length === 0) return;
			if (eraseConfirmed) {
				void send(markErased(targets, readTrashByAccount(queryClient)));
				return;
			}
			// A swipe only ever moves mail to Trash. The server leaves a row alone that
			// is there already, or in another folder by now, so there is nothing to ask.
			if (targets.every(({ permanent }) => permanent === false)) {
				void send(targets);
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
				void send(rows);
				return;
			}
			confirmDelete({
				targets: rows,
				count: rows.length,
				onConfirm: () =>
					void send(markErased(rows, readTrashByAccount(queryClient))),
			});
		},
		[send, queryClient, mailboxId, confirmDelete],
	);

	return { deleteMessages, isPending };
};
