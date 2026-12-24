/**
 * The folder each message of the open conversation was in when it came on screen.
 *
 * The app reads an open conversation again by itself, and another device or a
 * filter may have moved a message by then. Nothing on the screen says so, so a
 * move holds on to the folder the person opened the message in.
 */
const opened = new Map<string, string>();

interface Placed {
	messageId: string;
	mailboxId: string;
}

/** Starts over with the row a conversation was opened from, or with nothing. */
export const startOpenedFolders = (row?: Placed): void => {
	opened.clear();
	if (row) opened.set(row.messageId, row.mailboxId);
};

/** Adds what is new on screen, and drops what left it. */
export const keepOpenedFolders = (messages: readonly Placed[]): void => {
	const before = new Map(opened);
	opened.clear();
	for (const { messageId, mailboxId } of messages)
		opened.set(messageId, before.get(messageId) ?? mailboxId);
};

/** For messages the app itself moved: they count from where they are next read. */
export const forgetOpenedFolders = (messageIds: readonly string[]): void => {
	for (const messageId of messageIds) opened.delete(messageId);
};

export const openedFolderOf = (messageId: string): string | undefined =>
	opened.get(messageId);
