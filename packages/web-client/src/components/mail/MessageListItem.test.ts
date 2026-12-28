import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { toImapDraftRowData } from "../../lib/drafts";
import { threadToRowData } from "./MessageListItem";

const NO_JUNK: ReadonlySet<string> = new Set();

const baseThread = (
	overrides: Partial<RemitImapThreadMessageResponse> = {},
): RemitImapThreadMessageResponse =>
	({
		threadMessageId: "tm-1",
		threadId: "th-1",
		messageId: "msg-1",
		accountConfigId: "acc-1",
		mailboxId: "mbx-1",
		sentDate: 0,
		isRead: true,
		hasAttachment: false,
		hasStars: false,
		star: "None",
		isDeleted: false,
		senderTrust: "unknown",
		spamVerdict: { state: "NotChecked" },
		spamCleared: false,
		abandonedMutation: "none",
		createdAt: 0,
		updatedAt: 0,
		...overrides,
	}) as RemitImapThreadMessageResponse;

describe("threadToRowData — labels", () => {
	it("carries the message's applied labels through to the row (issue #26)", () => {
		const row = threadToRowData(
			baseThread({
				labels: [{ labelId: "l1", name: "Receipts", color: "Blue" }],
			}),
			NO_JUNK,
		);
		assert.deepEqual(row.labels, [
			{ labelId: "l1", name: "Receipts", color: "Blue" },
		]);
	});

	it("carries no labels when the message has none", () => {
		const row = threadToRowData(baseThread(), NO_JUNK);
		assert.equal(row.labels, undefined);
	});
});

describe("threadToRowData — settlement (issue #1002)", () => {
	it("marks a row whose delete gave up and came back", () => {
		const row = threadToRowData(
			baseThread({ abandonedMutation: "delete" }),
			NO_JUNK,
		);
		assert.equal(row.settlement, "delete_failed");
	});

	// Issue #1229. Both give-ups hand the row back the same way, so before the
	// row named the mutation this rendered "Not deleted" over a move.
	it("marks a row whose move gave up as a move, not a delete", () => {
		const row = threadToRowData(
			baseThread({ abandonedMutation: "move" }),
			NO_JUNK,
		);
		assert.equal(row.settlement, "move_failed");
	});

	it("leaves any other row unmarked", () => {
		const row = threadToRowData(baseThread(), NO_JUNK);
		assert.equal(row.settlement, undefined);
	});
});

describe("the drafts row carries the same mark", () => {
	it("marks a delete that failed", () => {
		const row = toImapDraftRowData(baseThread({ abandonedMutation: "delete" }));
		assert.equal(row.settlement, "delete_failed");
	});
});
