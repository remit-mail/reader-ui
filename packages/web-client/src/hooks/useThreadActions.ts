/**
 * useThreadActions — the reading pane's verbs for one open thread.
 *
 * Delete, move and star, over the same mutation hooks the mailbox list uses.
 * The mailbox view keys them by its route; the unified inbox and Flagged are
 * cross-account, so they key by the open thread's own `mailboxId` /
 * `accountId` (#149).
 *
 * Answering a message is not here: reply, reply-all and forward are a segment
 * under the message, so they are a navigation rather than a verb a pane holds.
 */
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useCallback } from "react";
import { asOpenedNow } from "../lib/opened-folders";
import { useDeleteMessages } from "./useDeleteMessages";
import { useMailboxAccount } from "./useMailboxAccount";
import { useMoveMessages } from "./useMoveMessages";
import { useOnConversation } from "./useOnConversation";
import { useThreadConversation } from "./useThreadRow";
import { useToggleStar } from "./useToggleStar";

interface UseThreadActionsOptions {
	thread: RemitImapThreadMessageResponse | undefined;
	/**
	 * Whether the pane has this thread open, so its conversation is on screen
	 * and already fetched. The star then answers from that conversation: a list
	 * row is a copy that survives its listing, and once the mail no longer
	 * matches the browsed predicate the row stops being refreshed, so a star
	 * read off it is whatever was true when it was last listed (#602).
	 *
	 * A cursor target is not open — it answers from its own live listing row,
	 * because pulling a conversation for it would be a request per keystroke.
	 */
	isOpen?: boolean;
	/** Mailbox whose listings the mutations patch. Defaults to the thread's own. */
	mailboxId?: string;
	/** Account the move picker offers folders from. Defaults to the thread's own. */
	accountId?: string;
	onAfterOptimisticRemove?: (messageIds: string[]) => void;
}

export interface ThreadActions {
	mailboxId: string | undefined;
	accountId: string | undefined;
	isStarred: boolean | undefined;
	deleteThread: () => void;
	moveThread: (destinationMailboxId: string) => void;
	toggleStar: () => void;
}

export const useThreadActions = ({
	thread,
	isOpen = false,
	mailboxId,
	accountId,
	onAfterOptimisticRemove,
}: UseThreadActionsOptions): ThreadActions => {
	const resolvedMailboxId = mailboxId ?? thread?.mailboxId;
	// `accountConfigId` is the caller's own identity, not an account: every
	// `/accounts/{accountId}/…` call made with it 404s. The row carries a real
	// `accountId` only when it came from the unified listing, so anything else
	// resolves through the mailbox cache.
	const knownAccountId = accountId ?? thread?.accountId;
	const { accountId: mailboxAccountId } = useMailboxAccount(
		knownAccountId ? undefined : resolvedMailboxId,
	);
	const resolvedAccountId = knownAccountId ?? mailboxAccountId;
	const onConversation = useOnConversation();

	const { deleteMessages } = useDeleteMessages({
		mailboxId: resolvedMailboxId ?? "",
		threadId: thread?.threadId,
		onAfterOptimisticRemove,
	});

	const { moveMessages } = useMoveMessages({
		mailboxId: resolvedMailboxId ?? "",
		threadId: thread?.threadId,
		onAfterOptimisticRemove,
	});

	// The conversation the pane has open, off the entry `ConversationView` and
	// `useThreadRow` already hold, so the toolbar and the message card answer
	// from the same row for no extra request.
	const { threads: conversation } = useThreadConversation(
		isOpen ? thread?.threadId : undefined,
	);

	const openMessage = conversation.find(
		(message) => message.messageId === thread?.messageId,
	);
	const isStarred = openMessage?.hasStars ?? thread?.hasStars;

	const { toggleStar: toggleStarFor } = useToggleStar({
		threadId: thread?.threadId ?? "",
		mailboxId: resolvedMailboxId ?? "",
		messages: conversation,
	});

	const deleteThread = useCallback(() => {
		if (!thread) return;
		if (!resolvedAccountId || !resolvedMailboxId)
			throw new Error("Missing original message placement");
		void onConversation(
			thread,
			"delete",
			"Couldn't delete this conversation",
			(messages) =>
				deleteMessages(
					messages.map((message) => ({
						id: message.messageId,
						accountId: message.accountId ?? resolvedAccountId,
						mailboxId: message.mailboxId,
					})),
				),
		);
	}, [
		thread,
		onConversation,
		deleteMessages,
		resolvedAccountId,
		resolvedMailboxId,
	]);

	const moveThread = useCallback(
		(destinationMailboxId: string) => {
			if (!thread) return;
			const asOpened = asOpenedNow();
			void onConversation(
				thread,
				"move",
				"Couldn't move this conversation",
				(messages) =>
					moveMessages(messages.map(asOpened), destinationMailboxId),
			);
		},
		[thread, onConversation, moveMessages],
	);

	const toggleStar = useCallback(() => {
		if (!thread) return;
		toggleStarFor(thread.messageId, isStarred ?? false);
	}, [thread, isStarred, toggleStarFor]);

	return {
		mailboxId: resolvedMailboxId,
		accountId: resolvedAccountId,
		isStarred,
		deleteThread,
		moveThread,
		toggleStar,
	};
};
