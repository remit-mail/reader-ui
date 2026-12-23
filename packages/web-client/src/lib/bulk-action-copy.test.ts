import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	type BulkActionKind,
	bulkActionFailureDetail,
	bulkActionFailureTitle,
	bulkActionProgressLabel,
	bulkActionStoppedDetail,
	bulkActionStoppedTitle,
	bulkRunBusyRefusal,
} from "./bulk-action-copy.js";

const kinds: BulkActionKind[] = ["delete", "move", "markRead"];

describe("bulkActionProgressLabel", () => {
	test("names the action and both counts", () => {
		assert.equal(
			bulkActionProgressLabel("delete", 1200, 3412),
			"Deleting 1,200 of 3,412…",
		);
		assert.equal(
			bulkActionProgressLabel("move", 1200, 3412),
			"Moving 1,200 of 3,412…",
		);
		assert.equal(
			bulkActionProgressLabel("markRead", 1200, 3412),
			"Marking 1,200 of 3,412 as read…",
		);
	});
});

describe("bulkActionFailureTitle", () => {
	test("reports where a partly-done run stopped", () => {
		assert.equal(
			bulkActionFailureTitle("move", 3072, 4000),
			"Stopped after 3,072 — some messages couldn't be moved",
		);
	});

	test("drops the count when nothing landed", () => {
		assert.equal(
			bulkActionFailureTitle("markRead", 0, 2),
			"Couldn't mark these messages as read",
		);
		assert.equal(
			bulkActionFailureTitle("delete", 0, 2),
			"Couldn't delete these messages",
		);
		assert.equal(
			bulkActionFailureTitle("move", 0, 1),
			"Couldn't move this message",
		);
	});

	test("claims no failure that nobody confirmed", () => {
		assert.equal(
			bulkActionFailureTitle("delete", 0, 230, true),
			"230 messages may not have been deleted",
		);
		assert.equal(
			bulkActionFailureTitle("move", 100, 230, true),
			"Stopped after 100 — some messages may not have been moved",
		);
	});
});

describe("a run that stopped short of its match", () => {
	test("states what it reached and what became of the rest", () => {
		assert.equal(bulkActionStoppedTitle(1200), "Stopped after 1,200");
		assert.equal(
			bulkActionStoppedDetail("delete", 1200, 3412),
			"1,200 of 3,412 moved to Trash. The rest were not sent, apart from the ones already on their way when you stopped — those may still have gone through.",
		);
		assert.equal(
			bulkActionStoppedDetail("markRead", 1200, 3412),
			"1,200 of 3,412 marked as read. The rest were not sent, apart from the ones already on their way when you stopped — those may still have gone through.",
		);
	});

	// Stopping aborts the request on the wire; it does not un-send one the server
	// already took (#113). Promising the remainder is untouched would be a claim
	// the client cannot make about the batch that was in flight.
	test("stops short of promising the batch in flight never landed", () => {
		assert.match(
			bulkActionStoppedDetail("move", 1, 2),
			/may still have gone through/,
		);
	});

	test("never reads as a rejection — nothing was refused", () => {
		assert.doesNotMatch(
			bulkActionStoppedDetail("move", 1, 2),
			/rejected|couldn't/i,
		);
	});
});

test("a run over one message is a run over 1 message", () => {
	assert.match(
		bulkRunBusyRefusal("delete", 1, "Inbox"),
		/^A delete of 1 message in Inbox/,
	);
	assert.match(
		bulkRunBusyRefusal("markRead", 1, undefined),
		/^Marking 1 message as read/,
	);
	assert.match(
		bulkRunBusyRefusal("move", 1284, undefined),
		/^A move of 1,284 messages is/,
	);
});

describe("every action carries its own wording", () => {
	test("no two actions share a sentence", () => {
		const sentences: Array<(kind: BulkActionKind) => string> = [
			(kind) => bulkActionFailureTitle(kind, 0, 9),
			(kind) => bulkActionFailureTitle(kind, 5, 9),
			bulkActionFailureDetail,
			(kind) => bulkActionProgressLabel(kind, 1, 2),
			(kind) => bulkActionStoppedDetail(kind, 1, 2),
		];
		for (const render of sentences) {
			assert.equal(new Set(kinds.map(render)).size, kinds.length);
		}
	});
});
