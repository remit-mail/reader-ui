/**
 * A back-apply job reports two things that used to arrive as one error flag: it
 * never started, or its status could not be read (#526). The run screen is only
 * allowed to say nothing happened for the first.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RunState } from "@remit/ui";
import {
	type OrganizeJobReading,
	organizeRunState,
	savedRuleRun,
} from "./organize-run-state";

const reading = (
	over: Partial<OrganizeJobReading> = {},
): OrganizeJobReading => ({
	failure: undefined,
	isStarting: false,
	isRunning: false,
	isDone: false,
	isFailed: false,
	failedCount: 0,
	ruleSaved: false,
	...over,
});

describe("organizeRunState", () => {
	it("keeps a running job running when a status poll could not be read", () => {
		const state = organizeRunState(
			reading({
				isRunning: true,
				failure: {
					kind: "statusUnreadable",
					error: new Error("offline"),
					unconfirmed: false,
				},
			}),
		);
		assert.equal(state, "statusUnknown");
		assert.notEqual(state, "commitFailed");
	});

	it("keeps a finished job finished when a later poll fails", () => {
		// Polling stops on a terminal state, so the failing read is a window-focus
		// refetch over a job that already reported its counts.
		assert.equal(
			organizeRunState(
				reading({
					isDone: true,
					failure: {
						kind: "statusUnreadable",
						error: new Error("offline"),
						unconfirmed: false,
					},
				}),
			),
			"backApplyComplete",
		);
		assert.equal(
			organizeRunState(
				reading({
					isDone: true,
					failedCount: 3,
					failure: {
						kind: "statusUnreadable",
						error: new Error("offline"),
						unconfirmed: false,
					},
				}),
			),
			"backApplyFailed",
		);
	});

	it("does not call a failed job done when it names no failed message", () => {
		assert.equal(
			organizeRunState(reading({ isDone: true, isFailed: true })),
			"backApplyFailed",
		);
	});

	it("keeps a finished pass's ending when the retry over it could not be started", () => {
		// #552: the retry is a second create, and a create that failed over a pass
		// that already moved mail is not a pass that never ran.
		for (const ruleSaved of [true, false]) {
			assert.equal(
				organizeRunState(
					reading({
						ruleSaved,
						isDone: true,
						failedCount: 84,
						failure: {
							kind: "restartFailed",
							error: new Error("offline"),
							unconfirmed: false,
						},
					}),
				),
				"backApplyRestartFailed",
			);
		}
	});

	it("says nothing happened only when the create itself failed", () => {
		assert.equal(
			organizeRunState(
				reading({
					failure: {
						kind: "startFailed",
						error: new Error("nope"),
						unconfirmed: false,
					},
				}),
			),
			"commitFailed",
		);
	});

	it("leaves a saved rule standing when its pass never started", () => {
		assert.equal(
			organizeRunState(
				reading({
					ruleSaved: true,
					failure: {
						kind: "startFailed",
						error: new Error("nope"),
						unconfirmed: false,
					},
				}),
			),
			"backApplyStartFailed",
		);
	});

	it("reports a job that is starting or polling cleanly as running", () => {
		assert.equal(
			organizeRunState(reading({ isStarting: true })),
			"backApplyRunning",
		);
		assert.equal(
			organizeRunState(reading({ isRunning: true })),
			"backApplyRunning",
		);
	});

	it("has nothing to report before a commit", () => {
		assert.equal(organizeRunState(reading()), "saving");
	});
});

describe("savedRuleRun", () => {
	const run = (state: RunState, matched = 0, applied = 0, failed = 0) => ({
		state,
		matched,
		applied,
		failed,
	});

	it("waits for both the job and the direct run", () => {
		const running = run("backApplyRunning");
		const stopped = run("runStopped", 2, 1, 1);
		const failed = run("backApplyFailed", 5, 3, 2);
		assert.equal(savedRuleRun(running, stopped), running);
		assert.equal(savedRuleRun(failed, running), running);
	});

	it("keeps how the job went, and adds why a direct run was refused", () => {
		const failureReason = "A delete of 9 messages is still running.";
		const refused = { ...run("commitFailed"), failureReason };
		for (const job of [
			run("backApplyRunning", 5, 2),
			run("statusUnknown", 5, 2),
			run("backApplyComplete", 5, 5),
			run("backApplyFailed", 5, 3, 2),
		])
			assert.deepEqual(
				savedRuleRun<typeof refused | typeof job>(job, refused),
				{
					...job,
					failureReason,
				},
			);
	});

	it("says that a direct run may not have worked while the job goes on", () => {
		const direct = { ...run("runStopped", 2, 0, 2), unconfirmed: true };
		for (const job of [
			run("backApplyRunning", 5, 2),
			run("statusUnknown", 5, 2),
		])
			assert.deepEqual(savedRuleRun<typeof direct | typeof job>(job, direct), {
				...job,
				unconfirmed: true,
			});
	});

	it("gives the server's reason for a refused direct run while the job goes on", () => {
		const refusal = "That folder is read only.";
		const job = run("backApplyRunning", 5, 2);
		const direct = { ...run("runStopped", 2, 0, 2), refusal };
		assert.deepEqual(savedRuleRun<typeof direct | typeof job>(job, direct), {
			...job,
			refusal,
		});
	});

	it("isn't sure about the rest when the job isn't, and keeps why the direct run was refused", () => {
		const refusal = "That folder is read only.";
		const direct = { ...run("runStopped", 2, 0, 2), refusal };
		for (const state of [
			"backApplyStartFailed",
			"backApplyRestartFailed",
		] as const) {
			const job = { ...run(state), unconfirmed: true };
			const said: {
				state: RunState;
				unconfirmed?: boolean;
				refusal?: string;
			} = savedRuleRun<typeof direct | typeof job>(job, direct);
			assert.equal(said.state, "runStopped");
			assert.equal(said.unconfirmed, true);
			assert.equal(said.refusal, refusal);
		}
	});

	it("tells of ticked mail that was elsewhere, however the job went", () => {
		const direct = run("backApplyComplete", 2, 1, 1);
		for (const job of [
			run("backApplyRunning", 5, 2),
			run("backApplyFailed", 5, 3, 2),
			run("backApplyComplete", 5, 5),
		]) {
			const said: { state: RunState; failureReason?: string } = savedRuleRun(
				job,
				direct,
			);
			assert.equal(said.state, job.state);
			assert.match(said.failureReason ?? "", /moved or changed/);
		}
	});

	it("reports the one that fell short, and both as one", () => {
		const complete = run("backApplyComplete", 5, 5);
		const stopped = run("runStopped", 2, 1, 1);
		const failed = run("backApplyFailed", 5, 3, 2);
		assert.deepEqual(savedRuleRun(complete, stopped), {
			...run("runStopped", 7, 6, 1),
			remaining: undefined,
			unconfirmed: undefined,
		});
		assert.equal(savedRuleRun(failed, run("backApplyComplete", 2, 2)), failed);
		assert.deepEqual(savedRuleRun(failed, stopped), {
			...run("runStopped", 7, 4, 3),
			remaining: undefined,
			unconfirmed: undefined,
		});
		// This job failed without saying how much it left.
		assert.equal(savedRuleRun(run("backApplyFailed"), stopped).failed, 0);
	});

	it("keeps what is left past the job, whatever became of the direct run", () => {
		const job = { ...run("backApplyComplete", 500, 500), remaining: 320 };
		for (const direct of [
			run("backApplyComplete", 2, 2),
			run("runStopped", 2, 1, 1),
		])
			assert.equal(
				savedRuleRun<typeof job>(job, direct as typeof job).remaining,
				320,
			);
	});
});
