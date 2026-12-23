import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { wrapHttpFailure } from "../../lib/api";
import type { BulkRunOutcome } from "../../lib/bulk-actions";
import { bulkRunReport } from "./bulk-run-state";

const ended = (over: Partial<BulkRunOutcome> = {}): BulkRunOutcome => ({
	done: 0,
	failedIds: [],
	refused: 0,
	cancelled: false,
	...over,
});

const report = (
	over: Partial<Parameters<typeof bulkRunReport>[0]> = {},
): ReturnType<typeof bulkRunReport> =>
	bulkRunReport({
		matched: 100,
		outcome: undefined,
		failureReason: undefined,
		progressDone: 0,
		ruleSaved: false,
		isInDoubt: false,
		...over,
	});

describe("what the run screen says a bulk run did", () => {
	it("shows a run still going against what it was started with", () => {
		assert.deepEqual(report({ progressDone: 40 }), {
			state: "backApplyRunning",
			matched: 100,
			applied: 40,
			failed: 0,
			failedIds: [],
		});
	});

	it("ends a run that covered its match as complete", () => {
		const covered = report({ outcome: ended({ done: 100 }) });
		assert.equal(covered.state, "backApplyComplete");
		assert.equal(covered.applied, 100);
	});

	it("knows a failed call that may have worked from one that was refused", () => {
		for (const unconfirmed of [true, false]) {
			const failed = report({
				outcome: ended({ error: new Error("boom"), unconfirmed }),
			});
			assert.equal(failed.state, "commitFailed");
			assert.equal(failed.unconfirmed, unconfirmed);
		}
	});

	it("says why the server refused, and nothing of a call that may have worked", () => {
		const refusal = (error: unknown, unconfirmed: boolean) =>
			report({ outcome: ended({ error, unconfirmed }) }).refusal;
		const readOnly = { status: 403, message: "This folder is read only." };
		assert.equal(refusal(readOnly, false), "This folder is read only.");
		assert.equal(refusal(readOnly, true), undefined);
		// The prompt to choose a Trash folder answers this one.
		const noTrash = wrapHttpFailure(
			{
				message: "Nobody has confirmed which folder is Trash",
				code: "folder_role_unresolved",
				details: { reason: "unconfirmed", role: "Trash", accountId: "acc-1" },
			},
			409,
		);
		assert.equal(refusal(noTrash, false), undefined);
	});

	it("keeps the doubt of an earlier try until a retry gets past that batch", () => {
		const refused = { status: 403, message: "This folder is read only." };
		const again = (done: number) =>
			report({
				matched: 300,
				isInDoubt: true,
				outcome: ended({ done, error: refused }),
			});
		assert.equal(again(0).unconfirmed, true);
		assert.equal(again(0).refusal, undefined);
		assert.equal(again(100).unconfirmed, false);
		assert.equal(again(100).refusal, "This folder is read only.");
	});

	it("counts out what a finished delete was refused for", () => {
		const partly = report({ outcome: ended({ done: 100, refused: 3 }) });
		assert.equal(partly.state, "backApplyComplete");
		assert.equal(partly.applied, 97);
		assert.equal(partly.failed, 3);
	});

	it("carries a commit that never started, and why", () => {
		const never = report({ failureReason: "There is no Junk folder" });
		assert.equal(never.state, "commitFailed");
		assert.equal(never.failureReason, "There is no Junk folder");
		assert.equal(never.matched, 0);
	});

	it("says a run that errored before anything landed never started", () => {
		const threw = report({ outcome: ended({ error: new Error("500") }) });
		assert.equal(threw.state, "commitFailed");
	});

	it("names what a run left behind when its rule was saved", () => {
		const threw = report({
			matched: 2,
			outcome: ended({ error: new Error("500"), failedIds: ["a", "b"] }),
			ruleSaved: true,
		});
		assert.equal(threw.state, "runStopped");
		assert.equal(threw.matched, 2);
		assert.deepEqual(threw.failedIds, ["a", "b"]);
	});
});

/**
 * Regression for #113. A stop used to be read only between pages, so it always
 * landed with at least one batch already applied and `done === 0` could only
 * mean a failure. Aborting the request in flight makes zero the ordinary
 * outcome of stopping during the first batch — the only batch a selection of a
 * hundred or fewer ever has — and answering that with the danger screen told
 * the user nothing had changed while the server had most likely taken all of
 * them.
 */
describe("a run the user stopped", () => {
	it("reports a stop during the first batch as stopped, not as a failed start", () => {
		const stopped = report({
			matched: 100,
			outcome: ended({ cancelled: true, failedIds: Array(100).fill("m") }),
		});
		assert.equal(stopped.state, "runStopped");
		assert.notEqual(stopped.state, "commitFailed");
		assert.equal(stopped.applied, 0);
		assert.equal(stopped.failed, 100);
	});

	it("still reports a stop that got part-way", () => {
		const stopped = report({
			matched: 3000,
			outcome: ended({
				done: 1200,
				cancelled: true,
				failedIds: Array(1800).fill("m"),
			}),
		});
		assert.equal(stopped.state, "runStopped");
		assert.equal(stopped.applied, 1200);
		assert.equal(stopped.failed, 1800);
	});
});
