import type { RunState } from "@remit/ui";
import { callFailureReason } from "../../lib/bulk-action-copy";
import type { BulkRunOutcome } from "../../lib/bulk-actions";
import { isFolderRoleRefusal } from "../ui/folder-role-refusal";
import { isPlacementRefusal, PLACEMENT_WAIT } from "../ui/placement-refusal";

/** What the run screen knows about a chunked bulk run it is reporting on. */
export interface BulkRunReading {
	/** How many the run was started with. */
	matched: number;
	/** Set once the run has ended, for any reason. */
	outcome: BulkRunOutcome | undefined;
	/**
	 * Why the commit never started, when the reason is one the same commit cannot
	 * get past (#522).
	 */
	failureReason: string | undefined;
	/** Ids covered so far, read off the progress bar while the run is going. */
	progressDone: number;
	/** The run follows a rule that saved, so one that reached nothing is no failed commit. */
	ruleSaved: boolean;
	/** An earlier try of its first batch may have worked. */
	isInDoubt: boolean;
}

export interface BulkRunReport {
	state: RunState;
	matched: number;
	applied: number;
	failed: number;
	/** Ids the run leaves unconfirmed; the screen resolves them to rows. */
	failedIds: readonly string[];
	failureReason?: string;
	/** What the server said when it refused a call. */
	refusal?: string;
	/** The call that failed may have worked. */
	unconfirmed?: boolean;
}

const NOTHING_STARTED = {
	matched: 0,
	applied: 0,
	failed: 0,
	failedIds: [] as readonly string[],
};

const refusalOf = (error: unknown): string | undefined => {
	if (error === undefined) return undefined;
	// The appointment prompt answers that one.
	if (isFolderRoleRefusal(error)) return undefined;
	return isPlacementRefusal(error) ? PLACEMENT_WAIT : callFailureReason(error);
};

/**
 * Whether the batch a run broke off at may have worked, in this try or in one
 * before it. A refusal says nothing about the earlier try. A retry sends that
 * batch first, so a run that got past it settles the doubt.
 */
export const isLeftInDoubt = ({
	isInDoubt,
	outcome,
}: {
	isInDoubt: boolean;
	outcome?: BulkRunOutcome;
}): boolean =>
	outcome !== undefined &&
	(outcome.unconfirmed === true ||
		outcome.cancelled ||
		(isInDoubt && outcome.done === 0));

/**
 * What the run screen says a bulk run did.
 *
 * Stopping is read before counting, because a stop is not a failure however
 * little it reached (#113). Pressing Stop during the first batch — the only
 * batch a selection of 100 or fewer has — leaves `done` at zero while the
 * server has most likely applied all of them, and answering that with
 * "Couldn't start deleting / Nothing has changed" is both alarming and wrong.
 * Only a run that errored before anything landed has nothing to report but the
 * failure, and whether that failure can be trusted.
 */
export const bulkRunReport = ({
	matched,
	outcome,
	failureReason,
	progressDone,
	ruleSaved,
	isInDoubt,
}: BulkRunReading): BulkRunReport => {
	// Nothing was sent, and nothing about sending it again resolves what was
	// missing — so the screen carries why rather than the generic ending (#522).
	if (failureReason !== undefined) {
		return { ...NOTHING_STARTED, state: "commitFailed", failureReason };
	}
	if (!outcome) {
		return {
			state: "backApplyRunning",
			matched,
			applied: progressDone,
			failed: 0,
			failedIds: [],
		};
	}
	const applied = outcome.done - outcome.refused;
	if (!outcome.cancelled && outcome.error === undefined) {
		return {
			state: "backApplyComplete",
			matched,
			applied,
			failed: outcome.refused,
			failedIds: [],
		};
	}
	// The words for a stop already leave room for the batch on its way.
	const unconfirmed =
		!outcome.cancelled && isLeftInDoubt({ isInDoubt, outcome });
	const refusal = unconfirmed ? undefined : refusalOf(outcome.error);
	if (!outcome.cancelled && outcome.done === 0 && !ruleSaved) {
		return {
			...NOTHING_STARTED,
			matched: unconfirmed ? matched : 0,
			state: "commitFailed",
			refusal,
			unconfirmed,
		};
	}
	// The run stopped part-way. Nothing here was rejected: a returned bulk call
	// accepts every id in it, so the only failure this layer sees is a call that
	// threw or was aborted, and everything after it was never sent.
	return {
		state: "runStopped",
		matched,
		applied,
		failed: outcome.failedIds.length,
		failedIds: outcome.failedIds,
		refusal,
		unconfirmed,
	};
};
