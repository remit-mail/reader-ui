import {
	configOperationsGetConfigQueryKey,
	threadDetailOperationsListThreadMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapConfigDescriptionResponse,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import {
	isPlacementRefusal,
	placementRefusalBanner,
} from "../components/ui/placement-refusal";
import {
	callFailureBanner,
	refusedMoveBanner,
	unconfirmedTitle,
} from "../lib/bulk-action-copy";
import { type BulkActionTarget, runChunkedMutation } from "../lib/bulk-actions";
import { mayHaveHappened } from "../lib/error-classifier";
import { labelForMailboxId } from "../lib/folder-roles";
import { formatNumber } from "../lib/format";
import { sendMove } from "../lib/move-call";
import { invalidateSidebar, sidebarOptions } from "../lib/sidebar";
import {
	cancelThreadListQueries,
	EVERY_THREAD_LISTING,
	invalidateThreadListQueries,
	OPEN_THREAD,
	patchThreadListQueries,
	restoreThreadListQueries,
	snapshotThreadListQueries,
	type ThreadMessagesData,
	type ThreadMutationContext,
	threadListCacheKeys,
} from "../lib/thread-list-cache";
import { useFolderLabelTranslator } from "./useFolderLabelTranslator";

/**
 * A message and the folder to move it out of. The server leaves it alone when it is
 * in another one. Where the screen doesn't say that a message went elsewhere, this
 * is the folder it was opened in (`asOpened`).
 */
export type MessagePlacement = Pick<BulkActionTarget, "id" | "mailboxId">;

/** Messages of one folder. */
interface Move {
	messageIds: string[];
	sourceMailboxId: string;
	destinationMailboxId: string;
}

interface UseMoveMessagesOptions {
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
 * Mirrors `removeMessagesFromItems` in `useDeleteMessages` so the optimistic
 * patcher can be unit-tested without rendering React. The move flow needs the
 * same surface — rows leave the source view immediately and only restore on
 * server failure.
 */
export const removeMovedMessagesFromItems = (
	items: RemitImapThreadMessageResponse[],
	messageIds: Set<string>,
): RemitImapThreadMessageResponse[] =>
	items.filter((item) => !messageIds.has(item.messageId));

export const useMoveMessages = ({
	mailboxId,
	threadId,
	onAfterOptimisticRemove,
}: UseMoveMessagesOptions) => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const translator = useFolderLabelTranslator();

	const { mutateAsync, isPending, isError } = useMutation({
		mutationFn: ({ messageIds, sourceMailboxId, destinationMailboxId }: Move) =>
			sendMove({
				messageIds,
				destinationMailboxId,
				expectedMailboxId: sourceMailboxId,
			}),
		onMutate: async (variables): Promise<ThreadMutationContext> => {
			const messageIds = new Set(variables.messageIds);

			const threadMessagesPrefix = threadId
				? threadDetailOperationsListThreadMessagesQueryKey({
						path: { threadId },
					})
				: [];
			// The lists of the mailbox the messages leave, which is not the hook's
			// own in a list that spans accounts, and of the destination, plus the unified
			// cross-account listing that backs the unified inbox — moving from it has
			// to remove the row there too, not only from the per-mailbox
			// lists (#140, part of #149).
			const listPrefixes = threadListCacheKeys([
				mailboxId,
				variables.sourceMailboxId,
				variables.destinationMailboxId,
			]);

			// Only cancel the thread-messages query when we actually have a
			// threadId — passing an empty queryKey here would match every
			// query in the cache and cancel unrelated work (Copilot review,
			// PR #287). The list prefixes are always scoped so they're safe.
			await Promise.all([
				...(threadId
					? [queryClient.cancelQueries({ queryKey: threadMessagesPrefix })]
					: []),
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
							items: removeMovedMessagesFromItems(old.items, messageIds),
						};
					},
				);
			}

			patchThreadListQueries(queryClient, listPrefixes, (items) =>
				removeMovedMessagesFromItems(items, messageIds),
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
			invalidateThreadListQueries(
				queryClient,
				// A refused message sits in a folder nobody here knows.
				data && data.failureCount > 0
					? EVERY_THREAD_LISTING
					: [...context.listPrefixes, OPEN_THREAD],
			);
		},
	});

	const moveMessages = useCallback(
		async (
			messages: readonly MessagePlacement[],
			destinationMailboxId: string,
		): Promise<void> => {
			if (messages.length === 0) return;
			/** Names all the run didn't reach, not only the call that failed. */
			const reportFailure = (error: unknown, left: MessagePlacement[]) => {
				const count = left.length;
				// A placement refusal is a wait or a resync, not a failure to report as
				// one: the move was never made, and the banner says which.
				const placement = isPlacementRefusal(error);
				if (placement) {
					pushError(placementRefusalBanner(placement, count, "move"));
					return;
				}
				const failure = callFailureBanner(error);
				const folder = labelForMailboxId(
					destinationMailboxId,
					queryClient.getQueryData(sidebarOptions().queryKey)?.folders ?? [],
					queryClient.getQueryData<RemitImapConfigDescriptionResponse>(
						configOperationsGetConfigQueryKey(),
					)?.accounts ?? [],
					translator,
				);
				pushError({
					...failure,
					title: mayHaveHappened(error)
						? unconfirmedTitle("move", count)
						: count > 1
							? `Couldn't move ${formatNumber(count)} messages`
							: "Couldn't move this message",
					detail: [
						folder &&
							`${count > 1 ? "They were" : "It was"} going to ${folder}.`,
						failure.detail,
					]
						.filter(Boolean)
						.join(" "),
					reportDetail: failure.detail,
					target: [destinationMailboxId, ...left.map(({ id }) => id)].join(","),
					// The failed call may have moved the mail after all, and since then it
					// can have gone elsewhere, so this names the same folder again.
					onRetry: () => void send(left),
				});
			};
			const send = async (
				placed: readonly MessagePlacement[],
			): Promise<void> => {
				let refused = 0;
				// A call names one folder, and a run stops at its first failed call, so
				// each folder has its own run. The folder on screen goes first: its row
				// leaves at once.
				for (const sourceMailboxId of new Set([
					mailboxId,
					...placed.map((message) => message.mailboxId),
				])) {
					const outcome = await runChunkedMutation(
						placed
							.filter((message) => message.mailboxId === sourceMailboxId)
							.map((message) => message.id),
						(messageIds) =>
							mutateAsync({
								messageIds,
								sourceMailboxId,
								destinationMailboxId,
							}),
					);
					refused += outcome.refused;
					if (outcome.error !== undefined)
						reportFailure(
							outcome.error,
							outcome.failedIds.map((id) => ({
								id,
								mailboxId: sourceMailboxId,
							})),
						);
				}
				if (refused > 0)
					pushError({
						...refusedMoveBanner(refused, placed.length),
						target: placed.map(({ id }) => id).join(","),
					});
				void invalidateSidebar(queryClient);
			};

			await send(messages);
		},
		[mutateAsync, pushError, queryClient, translator, mailboxId],
	);

	return { moveMessages, isPending, isError };
};
