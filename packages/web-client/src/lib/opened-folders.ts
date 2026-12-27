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

/**
 * The folder each message was first seen in. A move or a delete that is refused
 * changes `opened`, so that the next one works, but not this: mail that was opened
 * outside Trash and is there by now stays there when it is deleted.
 */
const firstSeen = new Map<string, string>();

type Placed = Pick<RemitImapThreadMessageResponse, "messageId" | "mailboxId">;

/** Starts over with the row a conversation was opened from, or with nothing. */
export const startOpenedFolders = (row?: Placed): void => {
	opened.clear();
	firstSeen.clear();
	if (row) {
		opened.set(row.messageId, row.mailboxId);
		firstSeen.set(row.messageId, row.mailboxId);
	}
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
	for (const message of messages) {
		const { messageId, mailboxId } = message;
		const isSaid =
			hasAbandonedMove(message) ||
			hasAbandonedDelete(message) ||
			saysMoved(message);
		if (isSaid || !opened.has(messageId)) opened.set(messageId, mailboxId);
		if (isSaid || !firstSeen.has(messageId))
			firstSeen.set(messageId, mailboxId);
	}
};

/** For messages the app asked to move: they count from where they are next read. */
export const forgetOpenedFolders = (messageIds: readonly string[]): void => {
	for (const messageId of messageIds) opened.delete(messageId);
};

/** The app itself put these open messages in `mailboxId`, as the person asked. */
export const filedByPerson = (
	messageIds: readonly string[],
	mailboxId: string,
): void => {
	for (const messageId of messageIds)
		if (firstSeen.has(messageId)) firstSeen.set(messageId, mailboxId);
};

/**
 * `asOpened` for an action that has to wait for mail to load: it holds on to the
 * folders as they are now, also when the person has left the conversation by then.
 */
export const asOpenedNow = (): typeof asOpened => {
	const now = new Map(opened);
	const firstNow = new Map(firstSeen);
	return (message) => {
		const placed = asOpened(message);
		return {
			...placed,
			mailboxId: now.get(placed.id) ?? placed.mailboxId,
			openedIn: firstNow.get(placed.id) ?? placed.openedIn,
		};
	};
};

/**
 * A message to move or delete, in the folder the person opened it in. `openedIn` is
 * that folder too, also after a move or a delete that was refused.
 */
export const asOpened = ({ messageId, mailboxId }: Placed) => ({
	id: messageId,
	mailboxId: opened.get(messageId) ?? mailboxId,
	openedIn: firstSeen.get(messageId) ?? mailboxId,
});
