import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { conversationOptions } from "../lib/conversation";
import { useThreadListing } from "./useThreadListing";

/**
 * The messages of a conversation that are here so far, newest first, on the key
 * the reading pane already uses.
 *
 * Everything that needs the conversation resolves off this one cache entry rather
 * than a round trip of its own. A `threadId` of `undefined` asks for nothing.
 */
export const useThreadConversation = (threadId: string | undefined) =>
	useThreadListing({
		...conversationOptions(threadId ?? ""),
		enabled: Boolean(threadId),
	});

/**
 * A thread's own row for the message the reader pointed at.
 *
 * This is how a conversation answers for itself when no list holds it — a
 * cross-folder search hit, or an address pasted into a fresh tab.
 * `GET /threads/{threadId}/messages` returns the same row shape a listing does,
 * `mailboxId` included, so the thread id is the whole address even though the
 * mail is filed in some folder.
 *
 * A thread spans folders — the reader's own reply sits in Sent — so `messageId`
 * picks the row they pointed at. With none, the newest message answers. A row that
 * may still come with the older mail is not answered for by another.
 */
export const useThreadRow = (
	threadId: string | undefined,
	messageId: string | undefined,
): RemitImapThreadMessageResponse | undefined => {
	const { threads, hasNextPage } = useThreadConversation(threadId);
	const pointedAt = threads.find((item) => item.messageId === messageId);
	if (messageId && hasNextPage) return pointedAt;
	return pointedAt ?? threads.at(0);
};
