import { messageOperationsUpdateMessageFlagsMutation } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { invalidateInboxUnread } from "../lib/sidebar";
import {
	cancelThreadListQueries,
	invalidateThreadListQueries,
	patchThreadListQueries,
	restoreThreadListQueries,
	snapshotThreadListQueries,
	type ThreadMutationContext,
	threadListCacheKeys,
} from "../lib/thread-list-cache";

interface UseToggleStarOptions {
	threadId: string;
	/**
	 * The mailbox whose lists to patch when the starred message is not in
	 * `messages` — the browsed mailbox, which is where a list row lives.
	 */
	mailboxId: string;
	/**
	 * The thread's messages, when the caller has them. A conversation spans
	 * mailboxes (#46), so the lists to patch are the ones for the mailbox the
	 * starred message is actually in, not the one being browsed.
	 */
	messages?: RemitImapThreadMessageResponse[];
}

/**
 * The mailbox whose cached listings a mutation on `messageId` affects.
 *
 * The message's own mailbox, falling back to the browsed one when the thread's
 * messages are unknown or do not contain it. Starring a reply in Sent from a
 * conversation opened in INBOX has to patch Sent's lists; INBOX's do not hold
 * that message and patching them changes nothing.
 */
export const resolveMailboxForMessage = (
	messageId: string,
	messages: RemitImapThreadMessageResponse[] | undefined,
	fallbackMailboxId: string,
): string =>
	messages?.find((message) => message.messageId === messageId)?.mailboxId ??
	fallbackMailboxId;

export const toggleStarsInItems = (
	items: RemitImapThreadMessageResponse[],
	messageId: string,
	nextStarred: boolean,
): RemitImapThreadMessageResponse[] =>
	items.map((item) =>
		item.messageId === messageId ? { ...item, hasStars: nextStarred } : item,
	);

export const useToggleStar = ({
	threadId,
	mailboxId,
	messages,
}: UseToggleStarOptions) => {
	const queryClient = useQueryClient();
	const { pushError, solved } = useErrorBanners();

	const { mutate, isPending, variables } = useMutation({
		...messageOperationsUpdateMessageFlagsMutation(),
		onMutate: async (vars): Promise<ThreadMutationContext> => {
			const messageId = vars.path.messageId;
			const nextStarred = vars.body.isStarred ?? false;

			// The list caches to patch: the message's own mailbox plus the unified
			// cross-account listing that backs the unified inbox and the Flagged
			// view. Resolved from the shared source so this hook can never fall
			// behind the others on which listings exist (#149).
			const listPrefixes = threadListCacheKeys(
				[resolveMailboxForMessage(messageId, messages, mailboxId)],
				threadId,
			);

			await cancelThreadListQueries(queryClient, listPrefixes);

			const previousThreadsList = snapshotThreadListQueries(
				queryClient,
				listPrefixes,
			);

			patchThreadListQueries(queryClient, listPrefixes, (items) =>
				toggleStarsInItems(items, messageId, nextStarred),
			);

			return {
				listPrefixes,
				previousThreadsList,
			};
		},
		onSuccess: (_data, vars) => solved("starred", [vars.path.messageId]),
		onError: (err, vars, context) => {
			if (context) {
				restoreThreadListQueries(queryClient, context.previousThreadsList);
			}
			const nextStarred = vars.body.isStarred ?? false;
			pushError({
				title: nextStarred
					? "Couldn't star message"
					: "Couldn't unstar message",
				detail: formatErrorDetail(err),
				error: err,
				unsolved: { wanted: "starred", ids: [vars.path.messageId] },
			});
		},
		onSettled: (_data, _err, _vars, context) => {
			if (!context) return;
			invalidateThreadListQueries(queryClient, context.listPrefixes);
			// A star moves no other unread count.
			void invalidateInboxUnread(queryClient, { starred: true });
		},
	});

	const toggleStar = (messageId: string, currentlyStarred: boolean) => {
		mutate({
			path: { messageId },
			body: {
				isStarred: !currentlyStarred,
			},
		});
	};

	return {
		toggleStar,
		isPending,
		pendingMessageId: isPending ? variables?.path.messageId : undefined,
	};
};
