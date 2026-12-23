import assert from "node:assert";
import { describe, test } from "node:test";
import {
	type CheckAgainTarget,
	failuresOf,
	rescanBatches,
} from "./check-again.js";

const target = (
	messageId: string,
	accountId: string,
): CheckAgainTarget => ({
	messageId,
	accountId,
	mailboxId: `inbox-${accountId}`,
	threadId: undefined,
	subject: `Subject ${messageId}`,
});

describe("rescanBatches", () => {
	test("splits by account, then into tens, keeping the selection order", () => {
		const targets = [
			...Array.from({ length: 12 }, (_, i) => target(`a${i}`, "acct-a")),
			target("b0", "acct-b"),
		];
		const batches = rescanBatches(targets);
		assert.deepStrictEqual(
			batches.map((batch) => [
				batch.accountId,
				batch.targets.map((t) => t.messageId),
			]),
			[
				[
					"acct-a",
					["a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9"],
				],
				["acct-a", ["a10", "a11"]],
				["acct-b", ["b0"]],
			],
		);
	});
});

describe("failuresOf", () => {
	test("names each message left unchecked by its subject", () => {
		const [batch] = rescanBatches([target("m1", "acct"), target("m2", "acct")]);
		assert.ok(batch);
		assert.deepStrictEqual(
			failuresOf(batch, {
				successful: [],
				failed: [{ messageId: "m2", code: "RateLimited", retryable: true }],
			}),
			[
				{
					messageId: "m2",
					subject: "Subject m2",
					code: "RateLimited",
					retryable: true,
				},
			],
		);
	});
});
