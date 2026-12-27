import assert from "node:assert/strict";
import { test } from "node:test";
import type { RemitImapSyncPhase } from "@remit/api-http-client/types.gen.ts";
import { QueryClient } from "@tanstack/react-query";
import { SyncRoundTracker } from "./sync-round-tracker";

const ID = "acc-1";
const NO_ANSWER = new Error("Failed to fetch");

/** One account whose rounds are asked for at 100, 200 and so on. */
const track = () => {
	const heard: (number | "worked")[] = [];
	const tracker = new SyncRoundTracker(
		new QueryClient(),
		(_accountId, failures) => heard.push(failures),
		() => heard.push("worked"),
	);
	return {
		heard,
		tracker,
		asked: (round: number) => tracker.noteRequested(ID, round),
		noAnswer: () => tracker.noteRequestFailed(ID, NO_ANSWER),
		read: (syncPhase: RemitImapSyncPhase, round: number, lastSyncAt?: number) =>
			tracker.observe(ID, {
				accountId: ID,
				syncPhase,
				syncRequestedAt: round,
				lastSyncAt,
				mailboxes: [],
			}),
	};
};

test("counts a failed status and a request without an answer alike", () => {
	const { heard, asked, noAnswer, read } = track();
	noAnswer();
	asked(100);
	read("error", 100);
	noAnswer();
	assert.deepEqual(heard, [1, 2, 3]);
});

test("the queue's retry of a failed round ends the count", () => {
	const { heard, asked, read } = track();
	asked(100);
	read("error", 100);
	read("complete", 100);
	asked(200);
	read("error", 200);
	assert.deepEqual(heard, [1, "worked", 1]);
});

test("reading the last good round again does not end the count", () => {
	const { heard, asked, noAnswer, read } = track();
	asked(100);
	read("complete", 100);
	noAnswer();
	read("complete", 100);
	noAnswer();
	assert.deepEqual(heard, ["worked", 1, 2]);
});

test("counts a failed round that ends after the next one was asked for", () => {
	const { heard, asked, read } = track();
	asked(100);
	asked(200);
	read("error", 100);
	asked(300);
	read("error", 200);
	assert.deepEqual(heard, [1, 2]);
});

test("a round that worked between two readings ends the count", () => {
	const { heard, asked, read } = track();
	asked(100);
	read("error", 100, 50);
	read("error", 300, 50);
	read("error", 500, 401);
	assert.deepEqual(heard, [1, 2, "worked", 1]);
});

test("a phone that wakes without a connection each time does not count its wakes", () => {
	const { heard, asked, noAnswer } = track();
	noAnswer();
	asked(100);
	noAnswer();
	asked(200);
	noAnswer();
	noAnswer();
	assert.deepEqual(heard, [1, 1, 1, 2]);
});

test("a press does not count when it fails, and ends the count when it works", async () => {
	const { heard, asked, read, tracker } = track();
	asked(100);
	read("error", 100);

	const press = async (round: number, phase: "complete" | "error") => {
		const { accept, outcome } = tracker.beginPress(
			ID,
			() => {},
			new AbortController().signal,
		);
		accept(round);
		read(phase, round);
		assert.equal(await outcome, phase);
	};
	await press(200, "error");
	assert.deepEqual(heard, [1]);
	await press(300, "complete");
	assert.deepEqual(heard, [1, "worked"]);
});
