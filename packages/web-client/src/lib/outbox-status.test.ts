import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isOutboxListRow, showsLastError } from "./outbox-status.js";

describe("showsLastError", () => {
	test("sent must NOT surface an error — never show an error subtitle on success (issue #192)", () => {
		assert.equal(showsLastError("sent"), false);
	});

	test("failed and blocked surface their error", () => {
		assert.equal(showsLastError("failed"), true);
		assert.equal(showsLastError("blocked"), true);
	});

	test("unfiled surfaces its reason — the row exists only to carry it", () => {
		assert.equal(showsLastError("unfiled"), true);
	});

	test("queued and sending carry no error", () => {
		assert.equal(showsLastError("queued"), false);
		assert.equal(showsLastError("sending"), false);
	});
});

describe("isOutboxListRow", () => {
	test("hides draft and sent rows", () => {
		assert.equal(isOutboxListRow("draft"), false);
		assert.equal(isOutboxListRow("sent"), false);
	});

	test("shows queued, sending, failed, blocked", () => {
		assert.equal(isOutboxListRow("queued"), true);
		assert.equal(isOutboxListRow("sending"), true);
		assert.equal(isOutboxListRow("failed"), true);
		assert.equal(isOutboxListRow("blocked"), true);
	});

	test("keeps an unfiled row listed — it is the only copy the user has", () => {
		assert.equal(isOutboxListRow("unfiled"), true);
	});
});
