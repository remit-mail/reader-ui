import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	isOutboxListRow,
	outboxDisplayStatus,
	showsLastError,
} from "./outbox-status.js";

describe("outboxDisplayStatus", () => {
	test("returns null for draft", () => {
		assert.equal(outboxDisplayStatus({ status: "draft" }), null);
	});

	test("an unfiled message that went out stays unfiled", () => {
		assert.equal(
			outboxDisplayStatus({ status: "unfiled", sentAt: 1_750_000_000_000 }),
			"unfiled",
		);
	});

	test("an unfiled message without a sent time is unconfirmed", () => {
		assert.equal(outboxDisplayStatus({ status: "unfiled" }), "unconfirmed");
	});

	test("every other status shows as it is, with or without a sent time", () => {
		for (const status of [
			"queued",
			"sending",
			"sent",
			"failed",
			"blocked",
		] as const) {
			assert.equal(outboxDisplayStatus({ status }), status);
			assert.equal(
				outboxDisplayStatus({ status, sentAt: 1_750_000_000_000 }),
				status,
			);
		}
	});
});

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
