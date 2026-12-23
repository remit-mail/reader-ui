import type { PageBannerSeverity } from "@remit/ui";
import type { BulkRunOutcome } from "./bulk-actions";
import { type DeleteOutcome, deleteExpunges, formatNumber } from "./format";

/** A run ending, as the list banners it. */
export interface RunEndingBanner {
	severity: PageBannerSeverity;
	title: string;
	detail?: string;
}

/**
 * Wording for the three bulk actions a selection can run (#114). One place
 * per sentence the selection bar, the completion banner and the error banner
 * can say, so a new action is a row in these tables rather than a branch in
 * every caller.
 */
export type BulkActionKind = "delete" | "move" | "markRead";

const progressPhrase: Record<
	BulkActionKind,
	(done: string, total: string) => string
> = {
	delete: (done, total) => `Deleting ${done} of ${total}…`,
	move: (done, total) => `Moving ${done} of ${total}…`,
	markRead: (done, total) => `Marking ${done} of ${total} as read…`,
};

const pastTense: Record<BulkActionKind, string> = {
	delete: "moved to Trash",
	move: "moved",
	markRead: "marked as read",
};

/**
 * What the run did, in the past tense. A delete inside Trash expunges rather
 * than moves (#855), and that holds for a run that stopped halfway exactly as
 * it does for one that finished — the half that ran is still erased.
 */
const pastTenseFor = (kind: BulkActionKind, outcome: DeleteOutcome): string =>
	kind === "delete" && deleteExpunges(outcome)
		? "permanently deleted"
		: pastTense[kind];

const negated: Record<BulkActionKind, string> = {
	delete: "couldn't be deleted",
	move: "couldn't be moved",
	markRead: "couldn't be marked as read",
};

const failureTitle: Record<BulkActionKind, string> = {
	delete: "Couldn't delete these messages",
	move: "Couldn't move these messages",
	markRead: "Couldn't mark these messages as read",
};

const failureDetail: Record<BulkActionKind, string> = {
	delete: "The delete didn't finish.",
	move: "The move didn't finish.",
	markRead: "The update didn't finish.",
};

/** Running status while a chunked or escalated run is in flight. */
export const bulkActionProgressLabel = (
	kind: BulkActionKind,
	done: number,
	total: number,
): string => progressPhrase[kind](formatNumber(done), formatNumber(total));

/**
 * Shown once a run finishes with nothing left over. The second sentence is
 * the honest part: the bulk endpoints enqueue the IMAP write, so the mail
 * server is still applying it when this appears.
 *
 * A delete inside Trash expunges rather than moves (#855), so the run that just
 * finished is named by its outcome — telling a reader their mail is "moved to
 * Trash" after it was erased is the same lie the confirmation stopped telling,
 * one screen later.
 */
export const bulkActionCompletionText = (
	kind: BulkActionKind,
	done: number,
	outcome: DeleteOutcome = "trash",
): string =>
	`${formatNumber(done)} ${pastTenseFor(kind, outcome)}. Your mail server is still catching up.`;

/**
 * Shown when a run ended before it covered what it was started against. The
 * remainder was never sent, so that mail is where it was and only the user can
 * decide to run it again — which is why this is stated rather than left to a
 * list that quietly stops changing. Stopping aborts the request already on the
 * wire rather than un-sending it (#113), so what the copy can promise about the
 * remainder stops short of the batch that was in flight.
 */
export const bulkActionStoppedTitle = (done: number): string =>
	`Stopped after ${formatNumber(done)}`;

export const bulkActionStoppedDetail = (
	kind: BulkActionKind,
	done: number,
	total: number,
	outcome: DeleteOutcome = "trash",
): string =>
	`${formatNumber(done)} of ${formatNumber(total)} ${pastTenseFor(kind, outcome)}. The rest were not sent, apart from the ones already on their way when you stopped — those may still have gone through.`;

/** Error-banner title for a run stopped by an infrastructure failure. */
export const bulkActionFailureTitle = (
	kind: BulkActionKind,
	done: number,
): string =>
	done > 0
		? `Stopped after ${formatNumber(done)} — some messages ${negated[kind]}`
		: failureTitle[kind];

export const bulkActionFailureDetail = (kind: BulkActionKind): string =>
	failureDetail[kind];

/**
 * Mail the server refused to delete, because it was not as the request took it
 * to be. An erase is refused for mail that left the folder it was confirmed in,
 * so trying the same delete again is no way out of it.
 */
export const refusedDeleteBanner = (
	refused: number,
	asked: number,
	erase: boolean,
): RunEndingBanner => {
	const what =
		asked > 1
			? `${formatNumber(refused)} of ${formatNumber(asked)} messages`
			: "this message";
	if (erase) {
		return {
			severity: "warning",
			title: `Couldn't delete ${what}`,
			detail:
				refused > 1
					? "They were moved or changed after you saw them, so Remit left them alone. Find them in their current folder and delete them there if you still want to."
					: "It was moved or changed after you saw it, so Remit left it alone. Find it in its current folder and delete it there if you still want to.",
		};
	}
	return {
		severity: "warning",
		title: `Couldn't delete ${what} yet`,
		detail:
			refused > 1
				? "Something else moved them while the delete was being prepared. They are back where they now sit — try again."
				: "Something else moved it while the delete was being prepared. It is back where it now sits — try again.",
	};
};

/** Mail the server left where it was, because it had moved on since the ask. */
export const refusedMoveBanner = (
	refused: number,
	asked: number,
): RunEndingBanner => ({
	severity: "warning",
	title:
		asked > 1
			? `Couldn't move ${formatNumber(refused)} of ${formatNumber(asked)} messages`
			: "Couldn't move this message",
	detail:
		refused > 1
			? "Something else moved or changed them, so Remit left them where they are now."
			: "Something else moved or changed it, so Remit left it where it is now.",
});

/** Mail an undo left alone, because it is not where the undone action put it. */
export const refusedUndoBanner = (
	refused: number,
	asked: number,
): RunEndingBanner => ({
	severity: "warning",
	title:
		asked > 1
			? `Couldn't put back ${formatNumber(refused)} of ${formatNumber(asked)} messages`
			: "Couldn't put this message back",
	detail:
		refused > 1
			? "They were moved or deleted after that, so Remit left them alone."
			: "It was moved or deleted after that, so Remit left it alone.",
});

/** An undo gives way to newer work, which may be about the same mail. */
export const undoStoppedBanner = (
	left: readonly string[],
): RunEndingBanner => ({
	severity: "warning",
	title: "Undo stopped",
	detail: `You changed other mail before it finished, so ${
		left.length > 1
			? `${formatNumber(left.length)} messages were left as they are`
			: "1 message was left as it is"
	}.`,
});

const busyPhrase: Record<BulkActionKind, (count: string) => string> = {
	delete: (count) => `A delete of ${count} messages`,
	move: (count) => `A move of ${count} messages`,
	markRead: (count) => `Marking ${count} messages as read`,
};

/** `bulkRunBusyRefusal` without the folder's name, for a public report. */
export const BULK_RUN_BUSY = "Another bulk action is still running.";

/**
 * The commit that could not start, because the one still going owns the bar and
 * the Stop it would need. It names the run in flight and where it is, so the
 * user knows which screen to end it from rather than pressing a commit that
 * silently does nothing.
 */
export const bulkRunBusyRefusal = (
	kind: BulkActionKind,
	matched: number,
	mailboxLabel: string | undefined,
): string =>
	`${busyPhrase[kind](formatNumber(matched))}${
		mailboxLabel ? ` in ${mailboxLabel}` : ""
	} is still running — stop it first.`;

/**
 * How a run that has already ended is announced, or `null` when it announces
 * itself elsewhere.
 *
 * The run screen invites the user to close it and keeps going past that, so by
 * the time a run ends there is often no screen of its own left to say how it
 * went (#521) — the list says it instead. Three endings, and they are not the
 * same news: a run stopped short is a warning, because mail the user asked to
 * be acted on was left untouched; a run that covered everything is a passing
 * note; and a run stopped by a thrown batch already bannered where it threw, so
 * saying it twice is the one wrong answer.
 *
 * Pure, so the severity of each ending is pinned by its result rather than by
 * the shape of the caller that produces it.
 */
export const runEndingBanner = (
	kind: BulkActionKind,
	matched: number,
	outcome: BulkRunOutcome,
	deleteOutcome: DeleteOutcome,
): RunEndingBanner | null => {
	if (outcome.error !== undefined) return null;
	const applied = outcome.done - outcome.refused;
	if (outcome.cancelled) {
		return {
			severity: "warning",
			title: bulkActionStoppedTitle(applied),
			detail: bulkActionStoppedDetail(kind, applied, matched, deleteOutcome),
		};
	}
	// The refusal has its own banner, and nothing else happened.
	if (applied === 0 && outcome.refused > 0) return null;
	return {
		severity: "info",
		title: bulkActionCompletionText(kind, applied, deleteOutcome),
	};
};
