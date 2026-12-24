import type { RemitImapAccountSyncStatusResponse } from "@remit/api-http-client/types.gen.ts";
import type { QueryClient } from "@tanstack/react-query";
import { configOptions } from "./config-options";
import { HOT_WINDOW_MS } from "./hot-sync-window";
import { sidebarOptions } from "./sidebar";

/**
 * The read and star changes that a sync round has yet to follow, per account.
 *
 * The server accepts such a change before the mail server has it, and puts the
 * mail back without a word when the mail server refuses. So what is read right
 * after a change can be wrong a moment later. By the end of the first round asked
 * for after it, as a rule, the mail server has the change or our server undid it.
 *
 * Module state, like the hot sync window: a bulk run changes mail while no mail
 * screen is open, and a round can end after somebody left the mail.
 */
const unasked = new Map<string, symbol>();
const rounds = new Map<
	string,
	{ requestedAt: number; pollFastUntil: number }
>();

/** Counts for every account when none of the folders is known. */
export const noteFlagChange = (
	queryClient: QueryClient,
	mailboxIds: Iterable<string>,
): void => {
	const changed = new Set(mailboxIds);
	const folders =
		queryClient.getQueryData(sidebarOptions().queryKey)?.folders ?? [];
	const known = folders.filter(({ mailboxId }) => changed.has(mailboxId));
	const accounts =
		known.length > 0
			? known
			: (queryClient.getQueryData(configOptions().queryKey)?.accounts ?? []);
	for (const { accountId } of accounts) unasked.set(accountId, Symbol());
};

/** The change a round asked for now follows. Read before the request goes out. */
export const unaskedFlagChange = (accountId: string): symbol | undefined =>
	unasked.get(accountId);

/** Whether the round is now awaited. A change made during the request is not in it. */
export const awaitFlagRound = (
	accountId: string,
	change: symbol | undefined,
	requestedAt: number,
): boolean => {
	if (change === undefined || unasked.get(accountId) !== change) return false;
	unasked.delete(accountId);
	rounds.set(accountId, {
		requestedAt,
		pollFastUntil: Date.now() + HOT_WINDOW_MS,
	});
	return true;
};

/** Whether the awaited round is worth asking for sooner than the usual poll. */
export const isFlagRoundDue = (accountId: string): boolean =>
	Date.now() < (rounds.get(accountId)?.pollFastUntil ?? 0);

/**
 * Whether this answer completes the awaited round, which it does once. A failed
 * round says nothing of the change, so a later one has to.
 */
export const endsFlagRound = (
	accountId: string,
	{ syncPhase, syncRequestedAt }: RemitImapAccountSyncStatusResponse,
): boolean => {
	const round = rounds.get(accountId);
	return (
		round !== undefined &&
		syncPhase === "complete" &&
		(syncRequestedAt ?? 0) >= round.requestedAt &&
		rounds.delete(accountId)
	);
};

export const __resetFlagChanges = (): void => {
	unasked.clear();
	rounds.clear();
};
