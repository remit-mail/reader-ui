import assert from "node:assert";
import { describe, test } from "node:test";
import {
	type CheckAgainTarget,
	checkAgainFailureBanner,
	failuresOf,
	rescanBatches,
} from "./check-again.js";

const target = (messageId: string, accountId: string): CheckAgainTarget => ({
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

describe("checkAgainFailureBanner", () => {
	test("names each message left unchecked, and each cause once", () => {
		const [batch] = rescanBatches([
			target("m1", "acct"),
			target("m2", "acct"),
			target("m3", "acct"),
			target("m4", "acct"),
		]);
		assert.ok(batch);
		const failures = failuresOf(batch, {
			successful: [],
			failed: [
				{ messageId: "m2", code: "RateLimited", retryable: true },
				{ messageId: "m3", code: "NotFound", retryable: false },
				{ messageId: "m4", code: "RateLimited", retryable: true },
			],
		});
		const banner = checkAgainFailureBanner(failures, 4);
		assert.equal(banner.title, "Couldn't check 3 of 4 messages again");
		assert.equal(
			banner.detail,
			"Subject m2, Subject m4: try again in a minute. Subject m3: the message is gone from the server. No retry for this one.",
		);
		assert.doesNotMatch(banner.reportDetail, /Subject/);
	});

	test("names three subjects of a whole search, and counts the rest", () => {
		const failures = Array.from({ length: 1200 }, (_, index) => ({
			target: target(`m${index}`, "a"),
			code: "NotSettled" as const,
			retryable: true,
		}));
		const banner = checkAgainFailureBanner(failures, 3412);
		assert.equal(banner.title, "Couldn't check 1,200 of 3,412 messages again");
		assert.match(
			banner.detail,
			/^Subject m0, Subject m1, Subject m2 and 1,197 more: /,
		);
	});
});
