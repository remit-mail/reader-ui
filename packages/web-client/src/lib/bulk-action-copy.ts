import type { PageBannerSeverity } from "@remit/ui";
import {
	formatErrorDetail,
	type PushErrorInput,
} from "../components/ui/error-banners";
import type { BulkActionTarget, BulkRunOutcome } from "./bulk-actions";
import { mayHaveHappened } from "./error-classifier";
import { type DeleteOutcome, deleteExpunges, formatNumber } from "./format";
import { NetworkError } from "./network-error";

/** A run ending, as the list banners it. */
export interface RunEndingBanner {
	severity: PageBannerSeverity;
	title: string;
	detail?: string;
}

/**
 * Wording for the bulk actions a selection can run (#114). One place
 * per sentence the selection bar and the error banner can say, so a new action
 * is a row in these tables rather than a branch in every caller.
 */
export type BulkActionKind = "delete" | "move" | "markRead" | "label";

const progressPhrase: Record<
	BulkActionKind,
	(done: string, total: string) => string
> = {
	delete: (done, total) => `Deleting ${done} of ${total}…`,
	move: (done, total) => `Moving ${done} of ${total}…`,
	markRead: (done, total) => `Marking ${done} of ${total} as read…`,
	label: (done, total) => `Labelling ${done} of ${total}…`,
};

const pastTense: Record<BulkActionKind, string> = {
	delete: "moved to Trash",
	move: "moved",
	markRead: "marked as read",
	label: "labelled",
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

const participle: Record<BulkActionKind, string> = {
	delete: "deleted",
	move: "moved",
	markRead: "marked as read",
	label: "labelled",
};

const failureTitle: Record<BulkActionKind, (messages: string) => string> = {
	delete: (messages) => `Couldn't delete ${messages}`,
	move: (messages) => `Couldn't move ${messages}`,
	markRead: (messages) => `Couldn't mark ${messages} as read`,
	label: (messages) => `Couldn't label ${messages}`,
};

const failureDetail: Record<BulkActionKind, string> = {
	delete: "The delete didn't finish.",
	move: "The move didn't finish.",
	markRead: "The update didn't finish.",
	label: "The label didn't reach every message.",
};

/** Running status while a chunked or escalated run is in flight. */
export const bulkActionProgressLabel = (
	kind: BulkActionKind,
	done: number,
	total: number,
): string => progressPhrase[kind](formatNumber(done), formatNumber(total));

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

/** Why a call failed. A lost answer has only the browser's own words for it. */
export const callFailureReason = (error: unknown): string | undefined =>
	error instanceof NetworkError
		? "Remit got no answer."
		: formatErrorDetail(error);

/** The banner of a failed call, less its title. It is amber where the call may have worked. */
export const callFailureBanner = (
	error: unknown,
): Pick<PushErrorInput, "severity" | "detail" | "error"> => ({
	severity: mayHaveHappened(error) ? "warning" : "error",
	detail: callFailureReason(error),
	error,
});

/** Error-banner title for a call that failed but may have worked. */
export const unconfirmedTitle = (kind: BulkActionKind, count: number): string =>
	`${count === 1 ? "This message" : `${formatNumber(count)} messages`} may not have been ${participle[kind]}`;

/** Error-banner title for a run stopped by an infrastructure failure. */
export const bulkActionFailureTitle = (
	kind: BulkActionKind,
	done: number,
	matched: number,
	unconfirmed = false,
): string => {
	if (done > 0)
		return `Stopped after ${formatNumber(done)} — some messages ${unconfirmed ? "may not have been" : "couldn't be"} ${participle[kind]}`;
	if (unconfirmed) return unconfirmedTitle(kind, matched);
	return failureTitle[kind](matched === 1 ? "this message" : "these messages");
};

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
	/** Plain ids are only ever moved to Trash. */
	targets: readonly (string | BulkActionTarget)[],
): RunEndingBanner => {
	const isErase = (target: string | BulkActionTarget): boolean =>
		typeof target !== "string" && target.permanent === true;
	const erase = targets.some(isErase);
	/** A second try, whose first may have erased the mail. */
	const retried = targets.some(
		(target) => typeof target !== "string" && target.isRetry,
	);
	const what =
		asked > 1
			? `${formatNumber(refused)} of ${formatNumber(asked)} messages`
			: "this message";
	if (erase && retried) {
		const gone = targets.every(isErase)
			? "no longer in Trash"
			: "no longer there";
		return {
			severity: "warning",
			title:
				asked > 1
					? `${what} ${refused > 1 ? "are" : "is"} ${gone}`
					: `This message is ${gone}`,
			detail:
				refused > 1
					? "The first try may have deleted them already. If they were moved, Remit left them alone."
					: "The first try may have deleted it already. If it was moved, Remit left it alone.",
		};
	}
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

/** Mail the server left out of a run that otherwise worked. */
export const refusedBanner = (
	kind: BulkActionKind,
	refused: number,
	asked: number,
	targets: readonly (string | BulkActionTarget)[],
): RunEndingBanner => {
	if (kind === "move") return refusedMoveBanner(refused, asked);
	if (kind === "delete") return refusedDeleteBanner(refused, asked, targets);
	return {
		severity: "warning",
		title: failureTitle[kind](
			asked > 1
				? `${formatNumber(refused)} of ${formatNumber(asked)} messages`
				: "this message",
		),
	};
};

const busyPhrase: Record<BulkActionKind, (messages: string) => string> = {
	delete: (messages) => `A delete of ${messages}`,
	move: (messages) => `A move of ${messages}`,
	markRead: (messages) => `Marking ${messages} as read`,
	label: (messages) => `Labelling ${messages}`,
};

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
	`${busyPhrase[kind](matched === 1 ? "1 message" : `${formatNumber(matched)} messages`)}${
		mailboxLabel ? ` in ${mailboxLabel}` : ""
	} is still running — stop it first.`;

/** The banner of a run that was refused because another one is going. */
export const runRefusedBanner = (
	kind: BulkActionKind,
	count: number,
	{ reason }: { reason: string },
): PushErrorInput => ({
	title: bulkActionFailureTitle(kind, 0, count),
	detail: reason,
	// Without the folder's name, for a public report.
	reportDetail: "Another bulk action is still running.",
});

/**
 * What the list says about a run that ended after its own screen closed, or
 * `null` when there is nothing to say.
 *
 * Only a run somebody stopped is stated here, because mail they asked to be acted
 * on was left untouched. A run that covered everything shows in the list, and a
 * run stopped by a thrown batch already bannered where it threw.
 */
export const runEndingBanner = (
	kind: BulkActionKind,
	matched: number,
	outcome: BulkRunOutcome,
	deleteOutcome: DeleteOutcome,
): RunEndingBanner | null => {
	if (!outcome.cancelled || outcome.error !== undefined) return null;
	const applied = outcome.done - outcome.refused;
	return {
		severity: "warning",
		title: bulkActionStoppedTitle(applied),
		detail: bulkActionStoppedDetail(kind, applied, matched, deleteOutcome),
	};
};
