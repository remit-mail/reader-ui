/**
 * waitForMailboxSynced — the gate a dependent write (a filter, a move) holds
 * behind while a freshly-created folder is confirmed on the mail server. It
 * resolves only on `synced`, rejects distinctly on `failed` and on timeout, and
 * keeps polling while the row is still `pending`.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MailboxSyncStatus } from "@remit/domain-enums";
import {
	MAILBOX_SYNC_FAILED_MESSAGE,
	MAILBOX_SYNC_TIMEOUT_MESSAGE,
	type MailboxSyncSignal,
	waitForMailboxSynced,
} from "./mailbox-sync-wait.js";
import { NetworkError } from "./network-error.js";

const row = (
	syncStatus?: MailboxSyncSignal["syncStatus"],
	extra: Record<string, unknown> = {},
): MailboxSyncSignal & Record<string, unknown> => ({
	syncStatus,
	...extra,
});

describe("waitForMailboxSynced", () => {
	it("resolves with the confirmed row once it reaches synced", async () => {
		const responses = [
			row(MailboxSyncStatus.pending),
			row(MailboxSyncStatus.pending),
			row(MailboxSyncStatus.synced, { fullPath: "Server/Receipts" }),
		];
		let call = 0;
		const result = await waitForMailboxSynced({
			fetchMailbox: async () => responses[call++],
			pollIntervalMs: 1,
		});
		assert.equal(result.syncStatus, MailboxSyncStatus.synced);
		assert.equal(
			(result as Record<string, unknown>).fullPath,
			"Server/Receipts",
		);
		assert.equal(call, 3);
	});

	it("rejects with the failure message when the create is reported failed", async () => {
		await assert.rejects(
			waitForMailboxSynced({
				fetchMailbox: async () => row(MailboxSyncStatus.failed),
				pollIntervalMs: 1,
			}),
			(error: unknown) =>
				error instanceof Error && error.message === MAILBOX_SYNC_FAILED_MESSAGE,
		);
	});

	it("rejects with the timeout message when the row never confirms", async () => {
		let fetches = 0;
		await assert.rejects(
			waitForMailboxSynced({
				fetchMailbox: async () => {
					fetches += 1;
					return row(MailboxSyncStatus.pending);
				},
				timeoutMs: 50,
				pollIntervalMs: 1,
			}),
			{ message: MAILBOX_SYNC_TIMEOUT_MESSAGE },
		);
		assert.ok(fetches > 1, "polls more than once before timing out");
	});

	it("cuts off a read that never answers at the deadline", async () => {
		await assert.rejects(
			waitForMailboxSynced({
				fetchMailbox: (signal) =>
					new Promise((_, reject) => {
						// A cut-off request reaches the wait tagged by the api client.
						signal.addEventListener("abort", () =>
							reject(new NetworkError(signal.reason)),
						);
					}),
				timeoutMs: 5,
			}),
			{ message: MAILBOX_SYNC_TIMEOUT_MESSAGE },
		);
	});

	const isAbort = (error: unknown): boolean =>
		typeof error === "object" &&
		error !== null &&
		(error as { name?: unknown }).name === "AbortError";

	it("rejects without polling when the signal is already aborted", async () => {
		const controller = new AbortController();
		controller.abort();
		let fetches = 0;
		await assert.rejects(
			waitForMailboxSynced({
				signal: controller.signal,
				fetchMailbox: async () => {
					fetches += 1;
					return row(MailboxSyncStatus.pending);
				},
				pollIntervalMs: 1,
			}),
			isAbort,
		);
		assert.equal(fetches, 0);
	});

	it("stops polling and rejects when the signal aborts mid-wait", async () => {
		const controller = new AbortController();
		let fetches = 0;
		await assert.rejects(
			waitForMailboxSynced({
				signal: controller.signal,
				fetchMailbox: async () => {
					fetches += 1;
					if (fetches === 2) controller.abort();
					return row(MailboxSyncStatus.pending);
				},
				pollIntervalMs: 1,
			}),
			isAbort,
		);
		assert.equal(fetches, 2);
	});

	it("aborts an in-progress real timer delay", async () => {
		const controller = new AbortController();
		const pending = waitForMailboxSynced({
			signal: controller.signal,
			pollIntervalMs: 10_000,
			fetchMailbox: async () => row(MailboxSyncStatus.pending),
		});
		setTimeout(() => controller.abort(), 5);
		await assert.rejects(pending, isAbort);
	});
});
