import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	BULK_ACTION_CHUNK_SIZE,
	type BulkActionTarget,
	chunkIds,
	chunkTargets,
	runChunkedAction,
	runChunkedMutation,
} from "./bulk-actions.js";

/** A run nobody stops. */
const neverAborted = (): AbortSignal => new AbortController().signal;

/**
 * What an aborted request does: reject with the signal's own reason, whether it
 * was already aborted when the call was made or aborted while in flight.
 */
const abortable = (signal: AbortSignal): Promise<never> =>
	new Promise((_, reject) => {
		if (signal.aborted) {
			reject(signal.reason);
			return;
		}
		signal.addEventListener("abort", () => reject(signal.reason), {
			once: true,
		});
	});

const ids = (count: number, prefix = "m"): string[] =>
	Array.from({ length: count }, (_, i) => `${prefix}${i}`);

/** Ids from one account, as a materialized selection hands them over. */
const targets = (
	count: number,
	accountId: string = "acc-1",
	prefix = "m",
): BulkActionTarget[] =>
	ids(count, prefix).map((id) => ({ id, accountId, mailboxId: "inbox" }));

describe("chunkIds", () => {
	test("empty input yields no chunks", () => {
		assert.deepEqual(chunkIds([]), []);
	});

	test("exactly one chunk's worth stays a single chunk", () => {
		const got = chunkIds(ids(BULK_ACTION_CHUNK_SIZE));
		assert.equal(got.length, 1);
		assert.equal(got[0].length, BULK_ACTION_CHUNK_SIZE);
	});

	test("one over the boundary spills a second chunk of one", () => {
		const got = chunkIds(ids(BULK_ACTION_CHUNK_SIZE + 1));
		assert.equal(got.length, 2);
		assert.equal(got[0].length, BULK_ACTION_CHUNK_SIZE);
		assert.equal(got[1].length, 1);
	});

	test("preserves order across chunk boundaries", () => {
		const input = ids(BULK_ACTION_CHUNK_SIZE + 5);
		const got = chunkIds(input).flat();
		assert.deepEqual(got, input);
	});

	test("a custom size chunks accordingly", () => {
		assert.deepEqual(chunkIds(["a", "b", "c", "d", "e"], 2), [
			["a", "b"],
			["c", "d"],
			["e"],
		]);
	});
});

describe("chunkTargets", () => {
	// Regression for #872: the bulk endpoints reject a batch spanning accounts
	// before applying any of it, and the unified inbox and Flagged both span
	// accounts.
	test("never puts two accounts in one chunk", () => {
		assert.deepEqual(
			chunkTargets(
				[
					{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
					{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
					{ id: "a2", accountId: "acct-a", mailboxId: "inbox" },
				],
				100,
			),
			[["a1", "a2"], ["b1"]],
		);
	});

	test("never puts a row to erase in a chunk with a row to move", () => {
		const row = { accountId: "acct-a", mailboxId: "inbox" };
		assert.deepEqual(
			chunkTargets([
				{ ...row, id: "a1", permanent: false },
				{ ...row, id: "a2", mailboxId: "trash", permanent: true },
				{ ...row, id: "a3", permanent: false },
			]),
			[["a1", "a3"], ["a2"]],
		);
	});

	test("names one folder per chunk once a permanent delete is confirmed", () => {
		const row = { accountId: "acct-a", permanent: false };
		assert.deepEqual(
			chunkTargets([
				{ ...row, id: "a1", mailboxId: "inbox" },
				{ ...row, id: "a2", mailboxId: "archive" },
			]),
			[["a1"], ["a2"]],
		);
	});

	test("names one folder per chunk where the caller asks for that", () => {
		const row = { accountId: "acct-a" };
		assert.deepEqual(
			chunkTargets(
				[
					{ ...row, id: "a1", mailboxId: "inbox" },
					{ ...row, id: "a2", mailboxId: "archive" },
				],
				100,
				true,
			),
			[["a1"], ["a2"]],
		);
	});

	test("chunks each account by size on its own", () => {
		assert.deepEqual(
			chunkTargets(
				[
					{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
					{ id: "a2", accountId: "acct-a", mailboxId: "inbox" },
					{ id: "a3", accountId: "acct-a", mailboxId: "inbox" },
					{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
				],
				2,
			),
			[["a1", "a2"], ["a3"], ["b1"]],
		);
	});

	test("already scoped ids keep their place in the run as a group of their own", () => {
		assert.deepEqual(
			chunkTargets(
				["u1", { id: "a1", accountId: "acct-a", mailboxId: "inbox" }, "u2"],
				100,
			),
			[["u1", "u2"], ["a1"]],
		);
	});

	test("a single-account selection is one run of chunks, as before", () => {
		const got = chunkTargets(targets(BULK_ACTION_CHUNK_SIZE + 1, "acct-a"));
		assert.equal(got.length, 2);
		assert.equal(got[0].length, BULK_ACTION_CHUNK_SIZE);
	});

	test("empty input yields no chunks", () => {
		assert.deepEqual(chunkTargets([]), []);
	});
});

describe("runChunkedAction", () => {
	const noopProgress = () => undefined;

	// A select-all is walked a hundred ids at a time. Summed here so the caller
	// states the refusals once for the run, rather than pushing a banner per
	// chunk until the surface caps them.
	test("sums the rows the server refused across every chunk", async () => {
		const outcome = await runChunkedAction(
			Array.from({ length: 250 }, (_, i) => ({
				id: `m${i}`,
				accountId: "acc-1",
				mailboxId: "inbox",
			})),
			async (chunk) => ({
				successCount: chunk.length - 1,
				failureCount: 1,
			}),
			noopProgress,
			neverAborted(),
		);

		assert.equal(outcome.refused, 3, "one per chunk, over three chunks");
		assert.equal(outcome.done, 250, "every id was reached");
		assert.deepEqual(outcome.failedIds, [], "and none was left unattempted");
	});

	test("knows which rows were taken when the answer says so", async () => {
		const answers = [
			{ successCount: 2, failureCount: 0 },
			{ successCount: 1, failureCount: 1, messages: [{ messageId: "d" }] },
			{ successCount: 1, failureCount: 1 },
		];
		const outcome = await runChunkedMutation(
			["a|1", "b|1", "c|2", "d|2", "e|3", "f|3"].map((row) => {
				const [id, accountId] = row.split("|");
				return { id, accountId, mailboxId: "inbox" };
			}),
			async () => answers.shift() ?? assert.fail("a fourth call"),
		);
		assert.deepEqual(outcome.takenIds, ["a", "b", "d"]);
		assert.equal(outcome.refused, 2);
	});

	test("zero ids does nothing and reports done=0", async () => {
		const calls: string[][] = [];
		const outcome = await runChunkedAction(
			[],
			async (chunk) => {
				calls.push(chunk);
				return { successCount: chunk.length, failureCount: 0 };
			},
			noopProgress,
			neverAborted(),
		);
		assert.deepEqual(outcome, {
			done: 0,
			failedIds: [],
			takenIds: [],
			refused: 0,
			cancelled: false,
		});
		assert.equal(calls.length, 0);
	});

	test("sequences one call per 100-id chunk, in order", async () => {
		const input = targets(BULK_ACTION_CHUNK_SIZE + 1);
		const calls: string[][] = [];
		const outcome = await runChunkedAction(
			input,
			async (chunk) => {
				calls.push(chunk);
				return { successCount: chunk.length, failureCount: 0 };
			},
			noopProgress,
			neverAborted(),
		);
		assert.equal(calls.length, 2);
		assert.equal(calls[0].length, BULK_ACTION_CHUNK_SIZE);
		assert.equal(calls[1].length, 1);
		assert.equal(outcome.done, input.length);
		assert.deepEqual(outcome.failedIds, []);
	});

	test("a returned batch counts every id in it as accepted", async () => {
		const input = targets(5);
		const outcome = await runChunkedAction(
			input,
			async (chunk) => ({ successCount: chunk.length, failureCount: 0 }),
			noopProgress,
			neverAborted(),
		);
		assert.equal(outcome.done, input.length);
		assert.deepEqual(outcome.failedIds, []);
	});

	test("cancelling mid-run folds every unreached chunk into failedIds", async () => {
		const input = targets(BULK_ACTION_CHUNK_SIZE * 3);
		let calls = 0;
		const stop = new AbortController();
		const outcome = await runChunkedAction(
			input,
			async (chunk) => {
				calls++;
				if (calls === 1) stop.abort(); // cancel after the first chunk lands
				return { successCount: chunk.length, failureCount: 0 };
			},
			() => undefined,
			stop.signal,
		);
		assert.equal(outcome.cancelled, true);
		assert.equal(calls, 1);
		assert.equal(outcome.done, BULK_ACTION_CHUNK_SIZE);
		// The two chunks never attempted come back as not-yet-deleted.
		assert.equal(outcome.failedIds.length, BULK_ACTION_CHUNK_SIZE * 2);
	});

	test("an infra failure mid-run stops the run and reports the error", async () => {
		const input = targets(BULK_ACTION_CHUNK_SIZE * 2);
		const boom = new Error("network blip");
		const outcome = await runChunkedAction(
			input,
			async () => {
				throw boom;
			},
			noopProgress,
			neverAborted(),
		);
		assert.equal(outcome.error, boom);
		assert.equal(outcome.done, 0);
		assert.equal(outcome.failedIds.length, input.length);
	});

	test("a selection spanning accounts is sent as one batch per account", async () => {
		const calls: string[][] = [];
		const outcome = await runChunkedAction(
			[
				{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
				{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
				{ id: "a2", accountId: "acct-a", mailboxId: "inbox" },
			],
			async (chunk) => {
				calls.push(chunk);
				return { successCount: chunk.length, failureCount: 0 };
			},
			noopProgress,
			neverAborted(),
		);
		assert.deepEqual(calls, [["a1", "a2"], ["b1"]]);
		assert.equal(outcome.done, 3);
		assert.deepEqual(outcome.failedIds, []);
	});

	test("progress counts toward the whole selection, not toward each account", async () => {
		const seen: { done: number; total: number }[] = [];
		await runChunkedAction(
			[
				{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
				{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
			],
			async (chunk) => ({ successCount: chunk.length, failureCount: 0 }),
			(p) => seen.push(p),
			neverAborted(),
		);
		assert.deepEqual(seen, [
			{ done: 1, total: 2 },
			{ done: 2, total: 2 },
		]);
	});

	test("cancelling at an account boundary hands back the accounts never reached", async () => {
		const stop = new AbortController();
		const outcome = await runChunkedAction(
			[
				{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
				{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
				{ id: "c1", accountId: "acct-c", mailboxId: "inbox" },
			],
			async (chunk) => {
				stop.abort();
				return { successCount: chunk.length, failureCount: 0 };
			},
			() => undefined,
			stop.signal,
		);
		assert.equal(outcome.cancelled, true);
		assert.equal(outcome.done, 1);
		assert.deepEqual(outcome.failedIds, ["b1", "c1"]);
	});

	test("one account's batch failing leaves the rest unsent and says how far it got", async () => {
		const boom = new Error("500");
		const outcome = await runChunkedAction(
			[
				{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
				{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
			],
			async (chunk) => {
				if (chunk[0] === "b1") throw boom;
				return { successCount: chunk.length, failureCount: 0 };
			},
			() => undefined,
			neverAborted(),
		);
		assert.equal(outcome.error, boom);
		assert.equal(outcome.done, 1);
		assert.deepEqual(outcome.failedIds, ["b1"]);
	});

	test("the accounts behind a failed one are handed back whole, never half-sent", async () => {
		const calls: string[][] = [];
		const outcome = await runChunkedAction(
			[
				{ id: "a1", accountId: "acct-a", mailboxId: "inbox" },
				{ id: "b1", accountId: "acct-b", mailboxId: "inbox" },
				{ id: "c1", accountId: "acct-c", mailboxId: "inbox" },
			],
			async (chunk) => {
				calls.push(chunk);
				throw new Error("auth expired");
			},
			() => undefined,
			neverAborted(),
		);
		// The run stops where it threw rather than trying the accounts behind it:
		// what it hands back is exactly what is still untouched, which is what a
		// retry re-sends.
		assert.deepEqual(calls, [["a1"]]);
		assert.equal(outcome.done, 0);
		assert.deepEqual(outcome.failedIds, ["a1", "b1", "c1"]);
	});

	test("reports progress after each chunk", async () => {
		const input = targets(BULK_ACTION_CHUNK_SIZE + 1);
		const progressCalls: { done: number; total: number }[] = [];
		await runChunkedAction(
			input,
			async (chunk) => ({ successCount: chunk.length, failureCount: 0 }),
			(p) => progressCalls.push(p),
			neverAborted(),
		);
		assert.deepEqual(progressCalls, [
			{ done: BULK_ACTION_CHUNK_SIZE, total: input.length },
			{ done: input.length, total: input.length },
		]);
	});
});

// Regression for #113: a stop used to be a flag read between pages, so the
// search or delete already on the wire ran to completion — up to a hundred
// messages deleted after the press. The run's signal is now the call's signal.
describe("stopping a run that has a request in flight", () => {
	test("a bounded run reports the aborted batch as a clean stop, never an error", async () => {
		const stop = new AbortController();
		const calls: string[][] = [];
		const outcome = await runChunkedAction(
			targets(BULK_ACTION_CHUNK_SIZE * 3),
			async (chunk, signal) => {
				calls.push(chunk);
				stop.abort();
				return abortable(signal);
			},
			() => undefined,
			stop.signal,
		);
		assert.equal(outcome.cancelled, true);
		assert.equal(outcome.error, undefined);
		assert.equal(calls.length, 1, "nothing further left after the stop");
		assert.equal(outcome.done, 0);
		// The aborted batch may or may not have been accepted server-side, so it
		// comes back with the chunks never attempted rather than counted as done.
		assert.equal(outcome.failedIds.length, BULK_ACTION_CHUNK_SIZE * 3);
	});
});
