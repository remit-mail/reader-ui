/**
 * The files of the original that somebody took out of a forward, per draft. The
 * draft on the server doesn't say so, and one that is opened again before it is
 * complete gets every file it misses.
 */
const keyOf = (outboxMessageId: string): string =>
	`remit:taken-out:${outboxMessageId}`;

export const readTakenOut = (outboxMessageId: string | undefined): string[] => {
	if (!outboxMessageId) return [];
	try {
		return JSON.parse(localStorage.getItem(keyOf(outboxMessageId)) ?? "[]");
	} catch {
		return [];
	}
};

export const writeTakenOut = (
	outboxMessageId: string,
	partPaths: ReadonlySet<string>,
): void => {
	if (partPaths.size === 0) return;
	try {
		localStorage.setItem(
			keyOf(outboxMessageId),
			JSON.stringify([...partPaths]),
		);
	} catch {
		// Without storage the file is in the list again, where it can be taken out.
	}
};

export const dropTakenOut = (outboxMessageId: string | undefined): void => {
	if (!outboxMessageId) return;
	try {
		localStorage.removeItem(keyOf(outboxMessageId));
	} catch {
		// Without storage there is nothing to drop.
	}
};
