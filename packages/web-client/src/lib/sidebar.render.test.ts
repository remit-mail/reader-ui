/**
 * How often the mail view asks for the sidebar, on the app's own routes and
 * query client: once for the page, and once more for each change to its rows.
 */

import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { RemitImapSyncPhase } from "@remit/api-http-client/types.gen.ts";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { MARK_READ_DELAY_MS } from "../hooks/useMarkAsRead";
import { createShellQueryClient } from "../shell/query-client";
import { createDomHarness } from "../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeLabel,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../test-support/fixtures";
import { httpError, mockFetch } from "../test-support/http";
import { FRESHNESS_POLL_MS } from "./mail-freshness";
import { noopTelemetry } from "./telemetry";

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;
// jsdom has no layout. The shell reads its own width off these to decide which
// panes it mounts, and this one is wide enough for the nav and the open message.
globalThis.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
Object.defineProperty(HTMLElement.prototype, "clientWidth", {
	configurable: true,
	get: () => 1600,
});
globalThis.__REMIT_CONFIG__ = {
	apiUrl: "http://localhost",
	updateMode: "managed",
};
const { createAppRouter } = await import("../router");

test("a page asks for the sidebar once, and once for each change to it", async (t) => {
	mock.timers.enable({
		apis: ["setTimeout", "setInterval", "Date"],
		now: 1e12,
	});
	const accounts = ["acc-1", "acc-2"].map((accountId) =>
		makeAccount({ accountId, lastSyncAt: Date.now() }),
	);
	accounts.push(
		makeAccount({
			accountId: "mail-off",
			lastSyncAt: Date.now(),
			syncedServices: ["Calendar"],
		}),
	);
	const labels = Array.from({ length: 13 }, (_, index) => ({
		...makeLabel({
			labelId: `label-${index}`,
			name: `Label ${index}`,
			createdAt: index,
		}),
		unreadCount: index === 3 ? 7 : 0,
	}));
	let folders = [
		makeMailbox({ mailboxId: "inbox-1", fullPath: "INBOX" }),
		makeMailbox({ mailboxId: "work-1", fullPath: "Work" }),
		makeMailbox({
			mailboxId: "inbox-2",
			accountId: "acc-2",
			fullPath: "INBOX",
		}),
		makeMailbox({
			mailboxId: "inbox-off",
			accountId: "mail-off",
			fullPath: "INBOX",
		}),
	];
	const message = makeThreadMessage({
		messageId: "message-1",
		mailboxId: "inbox-1",
	});
	let failing = false;
	let syncPhase: RemitImapSyncPhase = "complete";
	const status = (accountId: string) => {
		const own = folders.filter((folder) => folder.accountId === accountId);
		return {
			accountId,
			syncPhase,
			// Every round carries its own stamp, a quiet one included.
			syncRequestedAt: Date.now(),
			mailboxCountTotal: own.filter((folder) => !folder.statusRefused).length,
			mailboxes: own.map((folder) => ({
				mailboxId: folder.mailboxId,
				fullPath: folder.fullPath,
				phase: "complete",
				messagesTotal: folder.messageCount,
				messagesSynced: folder.messageCount,
				highWaterMarkUid: folder.highWaterMarkUid,
				lastSyncedAt: folder.lastMessageSyncAt || undefined,
			})),
		};
	};
	const http = mockFetch(({ path, method, url }) => {
		if (path === "/config") return makeConfig(accounts);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") {
			// The second page holds the folders, without those of an account whose
			// Mail is off. The status answer still lists them.
			if (failing && url.includes("continuationToken")) return httpError(500);
			return url.includes("continuationToken")
				? makeSidebar(
						folders.filter(({ accountId }) => accountId !== "mail-off"),
					)
				: { ...makeSidebar([], labels), continuationToken: "folders" };
		}
		if (path.endsWith("/sync/status")) return status(path.split("/")[2] ?? "");
		if (path.endsWith("/sync"))
			return { triggered: true, requestedAt: Date.now() };
		if (path === "/threads" || path === "/threads/thread-1/messages")
			return { items: [message], count: 1 };
		if (path === "/messages/message-1")
			return {
				message: { messageId: "message-1", mailboxId: "inbox-1" },
				envelope: { from: [], to: [], cc: [], bcc: [], replyTo: [] },
				flags: [],
				references: [],
				bodyParts: [],
			};
		if (method === "POST") return { successCount: 1, failureCount: 0 };
		return { items: [] };
	});

	const queryClient = createShellQueryClient(false);
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({
			initialEntries: ["/mail/label/label-3/thread-1/message-1"],
		}),
	);
	const dom = createDomHarness({ queryClient, viewportWidth: 1600 });
	t.after(() => {
		dom.close();
		http.restore();
		mock.timers.reset();
	});
	const loads = () =>
		http.to("/sidebar").filter(({ url }) => !url.includes("continuationToken"))
			.length;
	const labelCounts = () =>
		http.calls.filter(({ url }) => /labelId=.*unread=true/.test(url));
	/** Until no request is open and what the last one brought is on screen. */
	const settle = async () => {
		let idleTurns = 0;
		while (idleTurns < 5) {
			await act(async () => {
				await new Promise((resolve) => setImmediate(resolve));
				mock.timers.tick(1);
			});
			idleTurns = queryClient.isFetching() === 0 ? idleTurns + 1 : 0;
		}
	};
	const advance = async (ms: number) => {
		act(() => mock.timers.tick(ms));
		await settle();
	};
	/** Lets the status poll run once and read what the folders say by then. */
	const round = async (phase: RemitImapSyncPhase = "complete") => {
		syncPhase = phase;
		const polls = http.to("/sync/status").length;
		await advance(FRESHNESS_POLL_MS);
		assert.equal(http.to("/sync/status").length, polls + accounts.length);
	};

	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await settle();
	// The router's pending screen holds the page for a moment.
	await advance(500);
	assert.equal(loads(), 1, "the page load");
	assert.deepEqual(
		http.calls.filter(({ path }) => /\/(?:labels|mailboxes)$/.test(path)),
		[],
		"label lists and folder lists",
	);
	assert.deepEqual(labelCounts(), []);
	assert.match(dom.text(), /Label 12/);
	assert.equal(
		dom.query('a[href$="/label/label-3"]')?.textContent,
		"Label 37",
		"the row carries its unread count",
	);
	assert.match(dom.text(), /7 unread/, "the label's own list shows the same");

	await advance(MARK_READ_DELAY_MS);
	assert.equal(http.to("/messages/flags").length, 1);
	assert.equal(loads(), 2, "a message marked read");

	const beforeQuiet = http.calls.length;
	await round();
	await round("syncing_others");
	await round();
	assert.deepEqual(
		http.calls
			.slice(beforeQuiet)
			.map(({ path }) => path)
			.filter((path) => /\/(?:sidebar|threads|messages)/.test(path)),
		[],
		"a round that changed no folder",
	);

	folders = folders.map((folder, index) =>
		index === 0 ? { ...folder, highWaterMarkUid: 1, messageCount: 1 } : folder,
	);
	await round("syncing_others");
	await round();
	assert.equal(loads(), 3, "new mail");

	// Mail read elsewhere moves no UID, and is only whole once the round is.
	folders = folders.map((folder) => ({ ...folder, lastMessageSyncAt: 1 }));
	await round("syncing_others");
	assert.equal(loads(), 3, "a round still running");
	await round();
	assert.equal(loads(), 4, "a round that changed a folder of each account");

	folders = folders.map((folder, index) =>
		index === 0 ? { ...folder, statusRefused: true } : folder,
	);
	failing = true;
	await round();
	assert.equal(loads(), 5, "a folder the mail server refuses to open");
	assert.match(dom.text(), /Label 12/, "a failed page keeps the rows shown");
	assert.doesNotMatch(dom.html(), /refuses to open/);
	await round("syncing_others");
	assert.equal(
		loads(),
		5,
		"a failed refresh waits for the next finished round",
	);
	failing = false;
	await round();
	assert.equal(loads(), 6, "the round after a refresh that failed");
	assert.match(dom.html(), /refuses to open/);
	await round();
	assert.equal(loads(), 6, "a quiet round after that");

	// A folder that opens again is synced, so its stamp moves.
	folders = folders.map((folder) => ({
		...folder,
		statusRefused: folder.mailboxId === "work-1",
		lastMessageSyncAt: folder.mailboxId === "inbox-1" ? 2 : 1,
	}));
	await round();
	assert.equal(loads(), 7, "one folder refused and another opened again");

	folders = folders.map((folder) => ({ ...folder, lastMessageSyncAt: 3 }));
	await round("error");
	assert.equal(loads(), 8, "a failed round that changed a folder");
	await round("error");
	assert.equal(loads(), 8, "a failed round that changed none");

	dom.click(dom.byLabel("Expand filters"));
	dom.click(dom.byText("button", "Has attachment"));
	await settle();
	assert.equal(labelCounts().length, 1, "a filtered label counts for itself");
	assert.match(dom.text(), /1 unread/);
});
