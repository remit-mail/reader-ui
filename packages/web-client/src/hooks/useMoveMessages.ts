import {
	configOperationsGetConfigQueryKey,
	threadDetailOperationsListThreadMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { messageBulkOperationsMoveMessages } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapConfigDescriptionResponse,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import {
	isPlacementRefusal,
	placementRefusalBanner,
} from "../components/ui/placement-refusal";
import { refusedMoveBanner } from "../lib/bulk-action-copy";
import { type BulkActionTarget, runChunkedMutation } from "../lib/bulk-actions";
import { labelForMailboxId } from "../lib/folder-roles";
import { invalidateSidebar, sidebarOptions } from "../lib/sidebar";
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
import { useFolderLabelTranslator } from "./useFolderLabelTranslator";

/** A message and the folder it is in. */
export type MessagePlacement = Pick<BulkActionTarget, "id" | "mailboxId">;

interface Move {
	messages: readonly MessagePlacement[];
	destinationMailboxId: string;
	expectedMailboxId?: string;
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
		mutationFn: async ({
			messages,
			destinationMailboxId,
			expectedMailboxId,
		}: Move) =>
			(
				await messageBulkOperationsMoveMessages({
					body: {
						messageIds: messages.map((message) => message.id),
						destinationMailboxId,
						expectedMailboxId,
					},
					throwOnError: true,
				})
			).data,
		onMutate: async (variables): Promise<ThreadMutationContext> => {
			const messageIds = new Set(
				variables.messages.map((message) => message.id),
			);

			const threadMessagesPrefix = threadId
				? threadDetailOperationsListThreadMessagesQueryKey({
						path: { threadId },
					})
				: [];
			// The lists of every mailbox the messages leave, which is not the hook's
			// own in a list that spans accounts, and of the destination, plus the unified
			// cross-account listing that backs the unified inbox — moving from it has
			// to remove the row there too, not only from the per-mailbox
			// lists (#140, part of #149).
			const listPrefixes = threadListCacheKeys([
				mailboxId,
				...variables.messages.map((message) => message.mailboxId),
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
		onSuccess: ({ failureCount }, vars) => {
			if (failureCount === 0) return;
			pushError(refusedMoveBanner(failureCount, vars.messages.length));
		},
		onError: (err, vars, context) => {
			if (context) {
				for (const entry of context.previousThreadMessages) {
					queryClient.setQueryData(entry.queryKey, entry.data);
				}
				restoreThreadListQueries(queryClient, context.previousThreadsList);
			}
			const count = vars.messages.length;
			// A placement refusal is a wait or a resync, not a failure to report as
			// one: the move was never made, and the banner says which.
			const placement = isPlacementRefusal(err);
			if (placement) {
				pushError(placementRefusalBanner(placement, count, "move"));
				return;
			}
			const reason = formatErrorDetail(err);
			const folder = labelForMailboxId(
				vars.destinationMailboxId,
				queryClient.getQueryData(sidebarOptions().queryKey)?.folders ?? [],
				queryClient.getQueryData<RemitImapConfigDescriptionResponse>(
					configOperationsGetConfigQueryKey(),
				)?.accounts ?? [],
				translator,
			);
			pushError({
				title:
					count > 1
						? `Couldn't move ${count} messages`
						: "Couldn't move this message",
				detail: [
					folder && `${count > 1 ? "They were" : "It was"} going to ${folder}.`,
					reason,
				]
					.filter(Boolean)
					.join(" "),
				reportDetail: reason,
				error: err,
				target: [
					vars.destinationMailboxId,
					...vars.messages.map((message) => message.id),
				].join(","),
				onRetry: () => void moveAgain(vars),
			});
		},
		onSettled: (data, _err, _vars, context) => {
			if (!context) return;
			// A refused message sits in a folder nobody here knows.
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

	const moveMessages = useCallback(
		async (
			messages: readonly MessagePlacement[],
			destinationMailboxId: string,
			/** Set when the server has to leave mail alone that is in another folder. */
			expectedMailboxId?: string,
		) => {
			if (messages.length === 0) return;
			await runChunkedMutation(
				messages.map((message) => message.id),
				async (ids) => {
					await mutateAsync({
						messages: messages.filter((message) => ids.includes(message.id)),
						destinationMailboxId,
						expectedMailboxId,
					});
				},
			);
			void invalidateSidebar(queryClient);
		},
		[mutateAsync, queryClient],
	);

	/**
	 * The failed call may have moved the mail after all, and since then it can have
	 * gone elsewhere. So it only moves what is still in the folder it came from.
	 */
	const moveAgain = async ({
		messages,
		destinationMailboxId,
		expectedMailboxId,
	}: Move) => {
		const sources = new Set(
			messages.map((message) => expectedMailboxId ?? message.mailboxId),
		);
		for (const source of sources)
			await moveMessages(
				expectedMailboxId
					? messages
					: messages.filter((message) => message.mailboxId === source),
				destinationMailboxId,
				source,
			);
	};

	return { moveMessages, isPending, isError };
};
