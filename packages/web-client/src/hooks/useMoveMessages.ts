import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapConfigDescriptionResponse,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import type { PushErrorInput } from "../components/ui/error-banners";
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
	const { pushError, solved } = useErrorBanners();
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

			// The lists of the mailbox the messages leave, which is not the hook's
			// own in a list that spans accounts, and of the destination, plus the unified
			// cross-account listing that backs the unified inbox — moving from it has
			// to remove the row there too, not only from the per-mailbox
			// lists (#140, part of #149).
			const listPrefixes = threadListCacheKeys(
				[mailboxId, variables.sourceMailboxId, variables.destinationMailboxId],
				threadId,
			);

			await cancelThreadListQueries(queryClient, listPrefixes);

			const previousThreadsList = snapshotThreadListQueries(
				queryClient,
				listPrefixes,
			);

			patchThreadListQueries(queryClient, listPrefixes, (items) =>
				removeMovedMessagesFromItems(items, messageIds),
			);

			onAfterOptimisticRemove?.(Array.from(messageIds));

			return {
				listPrefixes,
				previousThreadsList,
			};
		},
		onError: (_err, _vars, context) => {
			if (!context) return;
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
			const failureOf = (
				error: unknown,
				left: readonly MessagePlacement[],
			): PushErrorInput => {
				const count = left.length;
				const unsolved: PushErrorInput["unsolved"] = {
					wanted: "filed",
					ids: left.map(({ id }) => id),
					forRest: (rest) =>
						failureOf(
							error,
							left.filter(({ id }) => rest.includes(id)),
						),
				};
				// A placement refusal is a wait or a resync, not a failure to report as
				// one: the move was never made, and the banner says which.
				const placement = isPlacementRefusal(error);
				if (placement)
					return {
						...placementRefusalBanner(placement, count, "move"),
						unsolved,
					};
				const failure = callFailureBanner(error);
				const folder = labelForMailboxId(
					destinationMailboxId,
					queryClient.getQueryData(sidebarOptions().queryKey)?.folders ?? [],
					queryClient.getQueryData<RemitImapConfigDescriptionResponse>(
						configOperationsGetConfigQueryKey(),
					)?.accounts ?? [],
					translator,
				);
				return {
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
					unsolved,
				};
			};
			const send = async (
				placed: readonly MessagePlacement[],
			): Promise<void> => {
				let refused = 0;
				const settled = new Set<string>();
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
					const { takenIds, failedIds } = outcome;
					for (const id of [...takenIds, ...failedIds]) settled.add(id);
					if (takenIds.length > 0) solved("filed", [...takenIds, threadId]);
					if (outcome.error !== undefined)
						pushError(
							failureOf(
								outcome.error,
								failedIds.map((id) => ({ id, mailboxId: sourceMailboxId })),
							),
						);
				}
				if (refused > 0)
					pushError({
						...refusedMoveBanner(refused, placed.length),
						target: placed.map(({ id }) => id).join(","),
						unsolved: {
							wanted: "filed",
							ids: placed.map(({ id }) => id).filter((id) => !settled.has(id)),
						},
					});
				void invalidateSidebar(queryClient);
			};

			await send(messages);
		},
		[
			mutateAsync,
			pushError,
			solved,
			threadId,
			queryClient,
			translator,
			mailboxId,
		],
	);

	return { moveMessages, isPending, isError };
};
