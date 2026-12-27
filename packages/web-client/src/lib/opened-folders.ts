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

/** Messages the app itself moved, until it is known that the move was given up. */
const filed = new Set<string>();

type Placed = Pick<RemitImapThreadMessageResponse, "messageId" | "mailboxId">;

/** A refused message that opens again by itself, and where it was first seen. */
let reopened: (Placed & { threadId: string }) | undefined;

/** Starts over with the row a conversation was opened from, or with nothing. */
export const startOpenedFolders = (row?: Placed): void => {
	opened.clear();
	firstSeen.clear();
	filed.clear();
	if (!row) return;
	if (row.messageId !== reopened?.messageId)
		opened.set(row.messageId, row.mailboxId);
	firstSeen.set(row.messageId, row.mailboxId);
};

/** The person left this conversation, so its mail counts afresh from now on. */
export const endOpenedFolders = (threadId: string): void => {
	startOpenedFolders();
	if (reopened?.threadId === threadId) reopened = undefined;
};

/**
 * Adds what is new on screen. What leaves it stays known: a move that fails takes
 * its message off the screen for a moment. A message whose move or delete was
 * given up says so on screen, so it counts from the folder it is back in. So does
 * one whose card says that Remit moved it (`saysMoved`), from the folder it went to.
 * A copy that was given up doesn't count: its message never left its folder.
 *
 * `firstSeen` changes on a give-up only when the app made that move, and once: the
 * message can go on saying it after something else moved it.
 */
export const keepOpenedFolders = (
	messages: readonly RemitImapThreadMessageResponse[],
	saysMoved: (message: RemitImapThreadMessageResponse) => boolean,
): void => {
	for (const message of messages) {
		const { messageId, mailboxId } = message;
		const isGivenUp = hasAbandonedMove(message) || hasAbandonedDelete(message);
		const isSaid = saysMoved(message);
		if (reopened?.messageId === messageId) {
			firstSeen.set(messageId, reopened.mailboxId);
			reopened = undefined;
		}
		if (isGivenUp || isSaid || !opened.has(messageId))
			opened.set(messageId, mailboxId);
		const isBack = isGivenUp && filed.delete(messageId);
		if (isBack || isSaid || !firstSeen.has(messageId))
			firstSeen.set(messageId, mailboxId);
	}
};

/** For messages the app asked to move: they count from where they are next read. */
export const forgetOpenedFolders = (messageIds: readonly string[]): void => {
	for (const messageId of messageIds) opened.delete(messageId);
};

/**
 * The server refused to delete this message, which closed on the way. When it is
 * in Trash by now, the next delete leaves it there and doesn't ask to erase it.
 */
export const keepFirstSeen = (messageId: string, mailboxId: string): void => {
	firstSeen.set(messageId, mailboxId);
};

/**
 * As `keepFirstSeen`, for a message that is opened again. The app may not have read
 * yet where it went, so it counts from where it is next read.
 */
export const reopenRefused = (message: NonNullable<typeof reopened>): void => {
	reopened = message;
};

/** The app itself put these open messages in `mailboxId`, as the person asked. */
export const filedByPerson = (
	messageIds: readonly string[],
	mailboxId: string,
): void => {
	for (const messageId of messageIds)
		if (firstSeen.has(messageId)) {
			firstSeen.set(messageId, mailboxId);
			filed.add(messageId);
		}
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
			firstSeenIn: firstNow.get(placed.id) ?? placed.firstSeenIn,
		};
	};
};

/**
 * A message to move or delete, in the folder the person opened it in. `firstSeenIn`
 * is that folder too, also after a move or a delete that was refused.
 */
export const asOpened = ({ messageId, mailboxId }: Placed) => ({
	id: messageId,
	mailboxId: opened.get(messageId) ?? mailboxId,
	firstSeenIn: firstSeen.get(messageId) ?? mailboxId,
});
