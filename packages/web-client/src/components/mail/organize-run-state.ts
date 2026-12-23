import type { RunState } from "@remit/ui";
import type { OrganizeJobFailure } from "../../hooks/useOrganizeJob";

interface RunReading {
	state: RunState;
	matched: number;
	applied: number;
	failed: number;
	/** How many messages past the pass may still match. */
	remaining?: number;
	/** Why the run never started, when sending it again cannot get past it. */
	failureReason?: string;
	/** What the server said when it refused a call. */
	refusal?: string;
	/** The call that failed may have worked. */
	unconfirmed?: boolean;
}

const MOVED_MEANWHILE =
	"It was moved or changed in the meantime. Find it in the folder it is in now.";

const isUnderway = ({ state }: RunReading): boolean =>
	state === "saving" || state === "backApplyRunning";

/**
 * A saved rule files the inbox through its own job, and ticked mail in other
 * folders through a direct run. The screen waits for both. A direct run that broke
 * off is counted together with the job, because the rule is saved either way, and
 * the retry repeats what each of them left. A direct run that was refused has no
 * retry, so it only adds its reason to how the job goes. That, and a direct run
 * that failed or may not have worked, is said at once, because the wizard can be
 * closed while the job runs.
 */
export const savedRuleRun = <T extends RunReading>(
	job: T,
	direct: T | undefined,
): T => {
	if (!direct) return job;
	if (direct.failureReason !== undefined)
		return { ...job, failureReason: direct.failureReason };
	const isJobCovered = job.state === "backApplyComplete" && !job.remaining;
	if (direct.state === "backApplyComplete" && direct.failed > 0)
		return isJobCovered ? direct : { ...job, failureReason: MOVED_MEANWHILE };
	const { refusal } = direct;
	const refused = refusal === undefined ? job : { ...job, refusal };
	const going = direct.unconfirmed ? { ...job, unconfirmed: true } : refused;
	if (isUnderway(job)) return going;
	if (isUnderway(direct)) return direct;
	if (job.state === "statusUnknown") return going;
	if (direct.state === "backApplyComplete") return isJobCovered ? direct : job;
	const both = {
		...direct,
		matched: job.matched + direct.matched,
		applied: job.applied + direct.applied,
		// A job can fail without a count, and the direct run's would say too little.
		failed:
			job.state === "backApplyComplete" || job.failed > 0
				? job.failed + direct.failed
				: 0,
		remaining: job.remaining,
	};
	// A refusal speaks for the ticked mail only. The job may be moving the rest.
	return job.unconfirmed
		? { ...both, unconfirmed: true, refusal: undefined }
		: both;
};

/** What the run screen knows about a back-apply job it is reporting on. */
export interface OrganizeJobReading {
	failure: OrganizeJobFailure | undefined;
	isStarting: boolean;
	isRunning: boolean;
	isDone: boolean;
	/** The job ended as failed, which says nothing about single messages. */
	isFailed: boolean;
	failedCount: number;
	/**
	 * The pass belongs to a rule that already saved, so a pass that never started
	 * leaves the rule standing rather than leaving nothing behind.
	 */
	ruleSaved: boolean;
}

/**
 * What the run screen says the job is doing. A status that could not be read is
 * not a job that never started (#526), so what the job is doing is read before
 * what failed: a dropped poll leaves a running pass running and a finished one
 * finished, and only a create that never returned an id says nothing happened.
 *
 * A create that failed over a pass that already ran is that same distinction on
 * the create path (#552): the counts of the pass that ran stand, and what failed
 * is the retry.
 */
export const organizeRunState = ({
	failure,
	isStarting,
	isRunning,
	isDone,
	isFailed,
	failedCount,
	ruleSaved,
}: OrganizeJobReading): RunState => {
	if (failure?.kind === "restartFailed") return "backApplyRestartFailed";
	if (failure?.kind === "startFailed") {
		return ruleSaved ? "backApplyStartFailed" : "commitFailed";
	}
	if (isDone)
		return isFailed || failedCount > 0
			? "backApplyFailed"
			: "backApplyComplete";
	if (failure?.kind === "statusUnreadable") return "statusUnknown";
	if (isStarting || isRunning) return "backApplyRunning";
	return "saving";
};
