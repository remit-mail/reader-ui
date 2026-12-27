import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	hasAbandonedDelete,
	hasAbandonedMove,
} from "@remit/data-ports/message-settlement";

/**
 * The folder each message of the open conversation was in when it came on screen.
 *
 * The app reads an open conversation again by itself, and another device or a
 * filter may have moved a message by then. Where the screen doesn't say so, a move
 * or a delete names the folder the person opened the message in.
 */
const opened = new Map<string, string>();

type Placed = Pick<RemitImapThreadMessageResponse, "messageId" | "mailboxId">;

/** Starts over with the row a conversation was opened from, or with nothing. */
export const startOpenedFolders = (row?: Placed): void => {
	opened.clear();
	if (row) opened.set(row.messageId, row.mailboxId);
};

/**
 * Adds what is new on screen. What leaves it stays known: a move that fails takes
 * its message off the screen for a moment. A message whose move or delete was
 * given up says so on screen, so it counts from the folder it is back in. So does
 * one whose card says that Remit moved it (`saysMoved`), from the folder it went to.
 * A copy that was given up doesn't count: its message never left its folder.
 */
export const keepOpenedFolders = (
	messages: readonly RemitImapThreadMessageResponse[],
	saysMoved: (message: RemitImapThreadMessageResponse) => boolean,
): void => {
	for (const message of messages)
		if (
			!opened.has(message.messageId) ||
			hasAbandonedMove(message) ||
			hasAbandonedDelete(message) ||
			saysMoved(message)
		)
			opened.set(message.messageId, message.mailboxId);
};

/** For messages the app itself moved: they count from where they are next read. */
export const forgetOpenedFolders = (messageIds: readonly string[]): void => {
	for (const messageId of messageIds) opened.delete(messageId);
};

/**
 * `asOpened` for an action that has to wait for mail to load: it holds on to the
 * folders as they are now, also when the person has left the conversation by then.
 */
export const asOpenedNow = (): typeof asOpened => {
	const now = new Map(opened);
	return (message) => {
		const placed = asOpened(message);
		return { ...placed, mailboxId: now.get(placed.id) ?? placed.mailboxId };
	};
};

/** A message to move or delete, in the folder the person opened it in. */
export const asOpened = ({ messageId, mailboxId }: Placed) => ({
	id: messageId,
	mailboxId: opened.get(messageId) ?? mailboxId,
});
