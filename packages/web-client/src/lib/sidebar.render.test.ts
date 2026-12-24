/**
 * How often the mail view asks for the sidebar, on the app's own routes and
 * query client: once for the page, and once more for each change to its rows.
 */

import assert from "node:assert/strict";
import { mock, type TestContext, test } from "node:test";
import { syncOperationsGetSyncStatusOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountSyncStatusResponse,
	RemitImapSyncPhase,
} from "@remit/api-http-client/types.gen.ts";
import { hashKey, onlineManager } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { MARK_READ_DELAY_MS } from "../hooks/useMarkAsRead";
import { MIN_POLL_INTERVAL_MS } from "../hooks/useStaleAccountSync";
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
import { configOptions } from "./config-options";
import { __resetFlagChanges } from "./flag-changes";
import { __resetHotSyncWindow, HOT_WINDOW_MS } from "./hot-sync-window";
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

/** A request for the rows of the unified inbox or of a label. */
const isList = ({ path, url }: { path: string; url: string }) =>
	path === "/threads" &&
	/muted=false|labelId=/.test(url) &&
	!url.includes("results=false");

const statusKey = (accountId: string) =>
	syncOperationsGetSyncStatusOptions({ path: { accountId } }).queryKey;

interface OpenMailOptions {
	/** Whether this browser keeps mail for reading offline. */
	offline?: boolean;
	failing?: boolean;
	openList?: Promise<void>;
}

const openMail = async (
	t: TestContext,
	entry = "/mail/label/label-3",
	{ offline = false, ...answers }: OpenMailOptions = {},
) => {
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
		unreadCount: 0,
	}));
	const folders = [
		makeMailbox({ mailboxId: "inbox-1", fullPath: "INBOX" }),
		makeMailbox({ mailboxId: "work-1", fullPath: "Work", unseenCount: 5 }),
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
	const server = {
		folders,
		message,
		/** Reads in Work that the mail server has yet to take. Only the sidebar counts them. */
		waitingReads: 0,
		labelUnread: 7,
		inboxUnread: 1,
		/** Whether the sidebar's second page fails. */
		failing: false,
		failingCount: false,
		/** Whether the server refuses to mark mail as read. */
		refusingFlags: false,
		syncPhase: "complete" as RemitImapSyncPhase,
		folderPhase: "complete",
		/** Set to hold one round's stamp, as a retry does. */
		requestedAt: undefined as number | undefined,
		/** Accounts whose round is still running, whatever the phase of the others. */
		running: new Set<string>(),
		/** Set to keep the answer to a sync request open until the promise ends. */
		openSync: undefined as Promise<void> | undefined,
		/** The accounts whose status answer is kept open, each until its promise ends. */
		openStatus: new Map<string, Promise<void>>(),
		/** Set to keep the list's answer open until the promise ends. */
		openList: undefined as Promise<void> | undefined,
		...answers,
	};
	const status = (accountId: string) => {
		const own = server.folders.filter(
			(folder) => folder.accountId === accountId,
		);
		return {
			accountId,
			syncPhase: server.running.has(accountId)
				? ("syncing_others" as const)
				: server.syncPhase,
			// Every round carries its own stamp, a quiet one included.
			syncRequestedAt: server.requestedAt ?? Date.now(),
			mailboxCountTotal: own.filter((folder) => !folder.statusRefused).length,
			mailboxes: own.map((folder) => ({
				mailboxId: folder.mailboxId,
				fullPath: folder.fullPath,
				phase: server.folderPhase,
				messagesTotal: folder.messageCount,
				unseenCount: folder.unseenCount,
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
			if (server.failing && url.includes("continuationToken"))
				return httpError(500);
			return url.includes("continuationToken")
				? makeSidebar(
						server.folders
							.filter(({ accountId }) => accountId !== "mail-off")
							.map((folder) =>
								folder.mailboxId === "work-1"
									? {
											...folder,
											unseenCount: folder.unseenCount - server.waitingReads,
										}
									: folder,
							),
					)
				: {
						...makeSidebar(
							[],
							labels.map((label) =>
								label.labelId === "label-3"
									? { ...label, unreadCount: server.labelUnread }
									: label,
							),
						),
						continuationToken: "folders",
					};
		}
		if (path.endsWith("/sync/status")) {
			const accountId = path.split("/")[2] ?? "";
			const open = server.openStatus.get(accountId);
			return open ? open.then(() => status(accountId)) : status(accountId);
		}
		if (path.endsWith("/sync")) {
			const answer = { triggered: true, requestedAt: Date.now() };
			return server.openSync ? server.openSync.then(() => answer) : answer;
		}
		if (server.failingCount && url.includes("results=false"))
			return httpError(500);
		if (path === "/threads" || path === "/threads/thread-1/messages") {
			const page = {
				items: [server.message],
				count: url.includes("muted=false") ? server.inboxUnread : 1,
			};
			return server.openList && isList({ path, url })
				? server.openList.then(() => page)
				: page;
		}
		if (path === "/messages/message-1")
			return {
				message: { messageId: "message-1", mailboxId: "inbox-1" },
				envelope: { from: [], to: [], cc: [], bcc: [], replyTo: [] },
				flags: [],
				references: [],
				bodyParts: [],
			};
		if (path === "/messages/flags" && server.refusingFlags)
			return httpError(500);
		if (method === "POST") return { successCount: 1, failureCount: 0 };
		return { items: [] };
	});

	const queryClient = createShellQueryClient(offline);
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({
			initialEntries: [entry],
		}),
	);
	const dom = createDomHarness({ queryClient, viewportWidth: 1600 });
	t.after(() => {
		dom.close();
		http.restore();
		mock.timers.reset();
		__resetHotSyncWindow();
		__resetFlagChanges();
		Reflect.deleteProperty(document, "visibilityState");
	});
	const loads = () =>
		http.to("/sidebar").filter(({ url }) => !url.includes("continuationToken"))
			.length;
	const inboxCounts = () =>
		http.calls.filter(({ url }) => /muted=false.*unread=true/.test(url)).length;
	/** The folder's sidebar row: its name, then its unread count. */
	const row = (mailboxId: string) =>
		dom.query(`a[href$="/mail/${mailboxId}"]`)?.textContent;
	/**
	 * Until no request is open and what the last one brought is on screen. A query
	 * waiting to retry has none open.
	 */
	const settle = async () => {
		let idleTurns = 0;
		while (idleTurns < 5) {
			const sent = http.calls.length;
			await act(async () => {
				await new Promise((resolve) => setImmediate(resolve));
				mock.timers.tick(1);
			});
			const open = queryClient.isFetching({
				predicate: ({ state, queryHash }) =>
					server.openList === undefined &&
					state.fetchFailureCount === 0 &&
					![...server.openStatus.keys()].some(
						(accountId) => queryHash === hashKey(statusKey(accountId)),
					),
			});
			idleTurns = open === 0 && http.calls.length === sent ? idleTurns + 1 : 0;
		}
	};
	const advance = async (ms: number) => {
		act(() => mock.timers.tick(ms));
		await settle();
	};
	/** Lets the status poll run once and read what the folders say by then. */
	const round = async (phase: RemitImapSyncPhase = "complete") => {
		server.syncPhase = phase;
		const polls = http.to("/sync/status").length;
		await advance(FRESHNESS_POLL_MS);
		assert.equal(http.to("/sync/status").length, polls + accounts.length);
	};

	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await settle();
	// The router's pending screen holds the page for a moment.
	await advance(500);
	return {
		accounts,
		queryClient,
		router,
		server,
		http,
		dom,
		loads,
		inboxCounts,
		row,
		settle,
		advance,
		round,
	};
};

test("a page asks for the sidebar once, and once for each change to it", async (t) => {
	const { server, http, dom, loads, inboxCounts, row, settle, advance, round } =
		await openMail(t, "/mail/label/label-3/thread-1/message-1");
	const labelCounts = () =>
		http.calls.filter(({ url }) => /labelId=.*unread=true/.test(url));

	assert.equal(loads(), 1, "the page load");
	assert.equal(inboxCounts(), 1, "the page load");
	assert.equal(row("inbox"), "Unified inbox1");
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

	server.inboxUnread = 0;
	await advance(MARK_READ_DELAY_MS);
	assert.equal(http.to("/messages/flags").length, 1);
	assert.equal(loads(), 2, "a message marked read");
	assert.equal(inboxCounts(), 2, "a message marked read");
	assert.equal(row("inbox"), "Unified inbox");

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

	server.folders = server.folders.map((folder, index) =>
		index === 0 ? { ...folder, highWaterMarkUid: 1, messageCount: 1 } : folder,
	);
	await round("syncing_others");
	await round();
	assert.equal(loads(), 3, "new mail");
	assert.equal(inboxCounts(), 3, "new mail");

	// Mail read elsewhere moves no UID, and is only whole once the round is.
	server.folders = server.folders.map((folder) => ({
		...folder,
		unseenCount: 1,
		lastMessageSyncAt: 1,
	}));
	await round("syncing_others");
	assert.equal(loads(), 3, "a round still running");
	await round();
	assert.equal(loads(), 4, "a round that changed a folder of each account");

	server.folders = server.folders.map((folder, index) =>
		index === 0 ? { ...folder, statusRefused: true } : folder,
	);
	server.failing = true;
	await round();
	assert.equal(loads(), 5, "a folder the mail server refuses to open");
	assert.match(dom.text(), /Label 12/, "a failed page keeps the rows shown");
	assert.doesNotMatch(dom.html(), /refuses to open/);
	server.failing = false;
	await advance(1000);
	assert.equal(loads(), 6, "the refresh that failed, tried again");
	assert.match(dom.html(), /refuses to open/);
	await round();
	assert.equal(loads(), 6, "a quiet round after that");

	// A folder that opens again is synced, so its stamp moves.
	server.folders = server.folders.map((folder) => ({
		...folder,
		statusRefused: folder.mailboxId === "work-1",
		lastMessageSyncAt: folder.mailboxId === "inbox-1" ? 2 : 1,
	}));
	await round();
	assert.equal(loads(), 7, "one folder refused and another opened again");

	server.folders = server.folders.map((folder) => ({
		...folder,
		unseenCount: 2,
		lastMessageSyncAt: 3,
	}));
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

test("a refused mark-read asks for the unread count once and keeps the number", async (t) => {
	const { server, http, dom, inboxCounts, row, advance } = await openMail(
		t,
		"/mail/label/label-3/thread-1/message-1",
	);
	const before = inboxCounts();

	server.refusingFlags = true;
	await advance(MARK_READ_DELAY_MS);

	assert.equal(http.to("/messages/flags").length, 1);
	assert.match(dom.text(), /Couldn't mark as read/);
	assert.equal(inboxCounts(), before + 1);
	assert.equal(row("inbox"), "Unified inbox1");
});

/** The background syncs run only in a tab that somebody looks at. */
const lookAtTab = () =>
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => "visible",
	});

test("a star that the mail server refused after our server took it goes away by itself", async (t) => {
	const { server, dom, advance, settle } = await openMail(
		t,
		"/mail/label/label-3/thread-1/message-1",
	);
	lookAtTab();
	const mail = { ...server.message, isRead: true };
	server.message = mail;
	await advance(MARK_READ_DELAY_MS);
	const rowStar = () => dom.query("svg.fill-warning");

	server.message = { ...mail, hasStars: true, star: "yellow" };
	dom.click(dom.byLabel("Add star"));
	await settle();
	dom.byLabel("Remove star");
	assert.ok(rowStar());

	server.message = mail;
	server.syncPhase = "error";
	await advance(MIN_POLL_INTERVAL_MS);
	dom.byLabel("Remove star");

	server.syncPhase = "complete";
	await advance(FRESHNESS_POLL_MS);
	dom.byLabel("Add star");
	assert.equal(rowStar(), null);
});

test("every count is right again after the mail server refused a mark-read", async (t) => {
	const { server, http, dom, loads, row, advance } = await openMail(
		t,
		"/mail/label/label-3/thread-1/message-1",
	);
	lookAtTab();
	const mail = server.message;
	const counts = () => [
		row("work-1"),
		row("inbox"),
		dom.query('a[href$="/label/label-3"]')?.textContent,
		dom.queryAll("span").find((one) => / unread$/.test(one.textContent ?? ""))
			?.textContent,
	];
	const before = ["Work5", "Unified inbox1", "Label 37", "7 unread"];
	assert.deepEqual(counts(), before);

	server.message = { ...mail, isRead: true };
	Object.assign(server, { waitingReads: 1, inboxUnread: 0, labelUnread: 6 });
	await advance(MARK_READ_DELAY_MS);
	assert.deepEqual(counts(), [
		"Work4",
		"Unified inbox",
		"Label 36",
		"6 unread",
	]);

	server.message = mail;
	Object.assign(server, { waitingReads: 0, inboxUnread: 1, labelUnread: 7 });
	const read = loads();
	server.syncPhase = "syncing_others";
	await advance(MIN_POLL_INTERVAL_MS);
	assert.equal(
		loads(),
		read,
		"a folder's count can be old until the round ends",
	);

	server.syncPhase = "complete";
	await advance(5000);
	assert.deepEqual(counts(), before);
	assert.equal(loads(), read + 1);

	await advance(FRESHNESS_POLL_MS);
	assert.equal(loads(), read + 1, "once per change");
	assert.equal(http.to("/messages/flags").length, 1, "not asked again");
});

/** The mail is read, and its star was just taken by the server. */
const starOpenMail = async (t: TestContext) => {
	const mail = await openMail(t, "/mail/label/label-3/thread-1/message-1");
	const { server, dom, advance, settle } = mail;
	lookAtTab();
	const unstarred = { ...server.message, isRead: true };
	server.message = unstarred;
	await advance(MARK_READ_DELAY_MS);
	const star = async () => {
		server.message = { ...unstarred, hasStars: true, star: "yellow" };
		dom.click(dom.byLabel("Add star"));
		await settle();
		server.message = unstarred;
	};
	return { ...mail, star };
};

test("a round from before the star does not count as the one after it", async (t) => {
	const { server, dom, star, advance, settle } = await starOpenMail(t);
	await advance(MIN_POLL_INTERVAL_MS);
	await advance(FRESHNESS_POLL_MS);

	const asked = Promise.withResolvers<void>();
	server.openSync = asked.promise;
	await advance(MIN_POLL_INTERVAL_MS);
	await star();
	server.openSync = undefined;
	asked.resolve();
	await settle();
	await advance(5000);
	dom.byLabel("Remove star");

	server.requestedAt = Date.now();
	await advance(MIN_POLL_INTERVAL_MS);
	await advance(5000);
	dom.byLabel("Remove star");

	server.requestedAt = undefined;
	await advance(5000);
	dom.byLabel("Add star");
});

test("a star has only its own account's round read the lists again", async (t) => {
	const { server, dom, loads, star, advance } = await starOpenMail(t);
	await advance(MIN_POLL_INTERVAL_MS);
	await advance(FRESHNESS_POLL_MS);
	const read = loads();

	await star();
	server.running.add("acc-2");
	await advance(MIN_POLL_INTERVAL_MS);
	await advance(5000);
	dom.byLabel("Add star");
	assert.equal(loads(), read + 1);

	server.running.clear();
	await advance(FRESHNESS_POLL_MS);
	assert.equal(loads(), read + 1);
});

test("a round that never ends is asked for at the usual pace after a while", async (t) => {
	const { server, http, accounts, star, advance } = await starOpenMail(t);
	await star();
	server.running.add("acc-1");
	await advance(MIN_POLL_INTERVAL_MS);
	for (let waited = 0; waited < HOT_WINDOW_MS; waited += 5000)
		await advance(5000);
	await advance(FRESHNESS_POLL_MS);

	const asked = http.to("/sync/status").length;
	for (let waited = 0; waited < FRESHNESS_POLL_MS; waited += 5000)
		await advance(5000);
	assert.equal(http.to("/sync/status").length, asked + accounts.length);
});

test("somebody who comes back to the mail has nothing read again for an old star", async (t) => {
	const { dom, router, loads, star, settle, advance } = await starOpenMail(t);
	await star();
	await advance(MIN_POLL_INTERVAL_MS);
	await advance(5000);
	dom.renderApp(null);
	await settle();
	dom.renderApp(createElement(RouterProvider, { router }));
	await advance(500);
	const read = loads();
	await advance(MIN_POLL_INTERVAL_MS);
	await advance(FRESHNESS_POLL_MS);
	assert.equal(loads(), read);
});

test("new mail that landed between the count and the sidebar is counted", async (t) => {
	const { server, inboxCounts, row, advance, round } = await openMail(
		t,
		"/mail/label/label-3/thread-1/message-1",
	);
	// The mark-read asks for both: the rows hold the new mail, the count does not.
	server.folders = server.folders.map((folder, index) =>
		index === 0 ? { ...folder, highWaterMarkUid: 1, messageCount: 1 } : folder,
	);
	await advance(MARK_READ_DELAY_MS);
	assert.equal(row("inbox"), "Unified inbox1");
	const before = inboxCounts();
	server.inboxUnread = 2;

	await round("syncing_others");
	assert.equal(row("inbox"), "Unified inbox2");
	assert.equal(inboxCounts(), before + 1);
});

test("an unread count that failed is asked for again by a Refresh, once, and by no poll", async (t) => {
	const { server, dom, loads, inboxCounts, row, settle, round } =
		await openMail(t);
	await round();
	const changeUnread = (unseenCount: number) => {
		server.inboxUnread = unseenCount;
		server.folders = server.folders.map((folder) => ({
			...folder,
			unseenCount,
			lastMessageSyncAt: unseenCount,
		}));
	};
	server.failingCount = true;
	changeUnread(2);
	await round();
	assert.equal(row("inbox"), "Unified inbox1", "the refresh that failed");
	const before = inboxCounts();
	const quietLoads = loads();

	// Every answer carries a new stamp, also for the account whose Mail is off.
	for (let quiet = 0; quiet < 4; quiet += 1)
		await round(quiet % 2 ? "complete" : "syncing_others");
	assert.equal(inboxCounts(), before, "status updates while the count fails");

	const refresh = async () => {
		dom.click(dom.byLabel("Refresh all accounts"));
		await settle();
	};
	await refresh();
	assert.equal(inboxCounts(), before + 1, "a quiet refresh that fails again");
	await round();
	assert.equal(inboxCounts(), before + 1, "a status update after it");

	server.failingCount = false;
	await refresh();
	assert.equal(inboxCounts(), before + 2, "a quiet refresh that succeeds");
	assert.equal(row("inbox"), "Unified inbox2");
	assert.equal(loads(), quietLoads, "every round was quiet");

	server.failingCount = true;
	changeUnread(3);
	await round();
	server.failingCount = false;
	changeUnread(4);
	const failed = inboxCounts();
	await refresh();
	assert.equal(inboxCounts(), failed + 1, "a refresh that finds a change");
	assert.equal(row("inbox"), "Unified inbox4");
});

test("a Refresh shows a count that changed when no folder did, as after muting a sender", async (t) => {
	const { server, dom, inboxCounts, loads, row, settle, round } =
		await openMail(t);
	await round();
	server.inboxUnread = 0;
	await round();
	assert.equal(row("inbox"), "Unified inbox1");
	const before = inboxCounts();
	const quietLoads = loads();

	dom.click(dom.byLabel("Refresh all accounts"));
	await settle();

	assert.equal(row("inbox"), "Unified inbox");
	assert.equal(inboxCounts(), before + 1);
	assert.equal(loads(), quietLoads, "the round was quiet");
});

test("new mail is counted while the sidebar could not load", async (t) => {
	const { server, inboxCounts, row, round } = await openMail(
		t,
		"/mail/label/label-3",
		{ failing: true },
	);
	await round();
	const before = inboxCounts();

	server.inboxUnread = 2;
	server.folders = server.folders.map((folder, index) =>
		index === 0 ? { ...folder, highWaterMarkUid: 1 } : folder,
	);
	await round();
	assert.equal(row("inbox"), "Unified inbox2");
	await round();
	assert.equal(inboxCounts(), before + 1);
});

test("Refresh asks for the unread count once, and once more for mail that lands before the round ends", async (t) => {
	const { server, dom, inboxCounts, row, settle, advance, round } =
		await openMail(t);
	await round();
	const before = inboxCounts();
	const refresh = async () => {
		dom.click(dom.byLabel("Refresh all accounts"));
		await settle();
		await advance(5000);
	};

	await refresh();
	assert.equal(inboxCounts(), before + 1, "a quiet round");

	// The first account's inbox is current before the rest of its folders are.
	server.requestedAt = Date.now() + 10_000;
	server.syncPhase = "syncing_others";
	server.folders = server.folders.map((folder) => ({
		...folder,
		lastMessageSyncAt: Date.now() + 10_000,
		...(folder.mailboxId === "inbox-1" && {
			highWaterMarkUid: 1,
			messageCount: 1,
			unseenCount: 1,
		}),
	}));
	server.inboxUnread = 2;
	await refresh();
	server.syncPhase = "complete";
	await advance(5000);

	assert.equal(row("inbox"), "Unified inbox2");
	assert.equal(
		inboxCounts(),
		before + 3,
		"one for the mail, one for the press",
	);
});

test("a quiet round that stamps every folder asks for no sidebar", async (t) => {
	const { server, loads, round } = await openMail(t);
	await round();
	const before = loads();

	for (let quiet = 0; quiet < 3; quiet += 1) {
		server.folders = server.folders.map((folder) => ({
			...folder,
			lastMessageSyncAt: Date.now(),
		}));
		await round();
	}

	assert.equal(loads(), before);
});

test("a folder's unread number follows the next finished round", async (t) => {
	const { server, loads, row, round } = await openMail(t);
	await round();
	const before = loads();
	const saveUnread = (unseenCount: number) => {
		server.folders = server.folders.map((folder) =>
			folder.mailboxId === "work-1" ? { ...folder, unseenCount } : folder,
		);
	};
	assert.equal(row("work-1"), "Work5");

	await t.test("when mail is read on another device", async () => {
		saveUnread(4);
		server.inboxUnread = 3;
		await round();
		assert.equal(row("work-1"), "Work4");
		assert.equal(row("inbox"), "Unified inbox3");
		assert.equal(loads(), before + 1);
	});

	// The retry finds the count already saved, so it does not sync the folder.
	await t.test(
		"when no poll saw the failed attempt that saved it",
		async () => {
			saveUnread(3);
			await round();
			assert.equal(row("work-1"), "Work3");
			assert.equal(loads(), before + 2);
		},
	);
});

test("a retry that succeeds under its round's stamp is compared again", async (t) => {
	const { server, dom, loads, round } = await openMail(t);
	await round();
	const before = loads();

	server.requestedAt = Date.now();
	await round("error");
	assert.equal(loads(), before, "a failed attempt that changed no folder");
	server.folders = server.folders.map((folder) =>
		folder.mailboxId === "work-1"
			? { ...folder, fullPath: "Projects" }
			: folder,
	);
	await round();
	assert.equal(loads(), before + 1);
	assert.match(dom.text(), /Projects/);
});

test("each failed attempt of one round shows the counts it saved", async (t) => {
	const { server, loads, row, round } = await openMail(t);
	await round();
	const before = loads();
	const saveUnread = (unseenCount: number) => {
		server.folders = server.folders.map((folder) =>
			folder.mailboxId === "work-1" ? { ...folder, unseenCount } : folder,
		);
	};

	server.requestedAt = Date.now();
	saveUnread(4);
	await round("error");
	assert.equal(row("work-1"), "Work4");
	saveUnread(3);
	await round("error");
	assert.equal(row("work-1"), "Work3");
	await round("error");
	assert.equal(loads(), before + 2, "the same answer again");

	// The labels on mail the failed attempts left behind only count now.
	await round();
	assert.equal(loads(), before + 3, "the round that then completed");
});

test("new mail that arrives in batches is counted again once the round completes", async (t) => {
	const { server, loads, round } = await openMail(t);
	await round();
	const before = loads();

	// As much mail left the folder as arrived, so only the UID moves.
	server.folderPhase = "syncing";
	server.folders = server.folders.map((folder) =>
		folder.mailboxId === "work-1" ? { ...folder, highWaterMarkUid: 9 } : folder,
	);
	await round("syncing_others");
	assert.equal(loads(), before + 1, "the first batch");
	server.folderPhase = "complete";
	await round();
	assert.equal(loads(), before + 2, "the batches after it");
});

/** New mail in both inboxes, while the second account's status answer is open. */
const openAnswer = async (t: TestContext) => {
	const mail = await openMail(t, "/mail/inbox/thread-1/message-1");
	const {
		queryClient,
		server,
		http,
		loads,
		inboxCounts,
		advance,
		settle,
		round,
	} = mail;
	await advance(MARK_READ_DELAY_MS);
	const lists = () => http.calls.filter(isList).length;
	const asked = () => ({
		lists: lists(),
		threads: http.to("/threads/thread-1/messages").length,
		sidebars: loads(),
		counts: inboxCounts(),
	});
	const start = asked();
	const since = () => {
		const now = asked();
		return {
			lists: now.lists - start.lists,
			threads: now.threads - start.threads,
			sidebars: now.sidebars - start.sidebars,
			counts: now.counts - start.counts,
		};
	};
	const mailIn = (...mailboxIds: string[]) => {
		server.folders = server.folders.map((folder) =>
			mailboxIds.includes(folder.mailboxId)
				? {
						...folder,
						highWaterMarkUid: folder.highWaterMarkUid + 1,
						messageCount: folder.messageCount + 1,
					}
				: folder,
		);
	};
	const { promise, resolve, reject } = Promise.withResolvers<void>();
	server.openStatus.set("acc-2", promise);
	mailIn("inbox-1", "inbox-2");
	await round();
	const answeredAt =
		queryClient.getQueryData<RemitImapAccountSyncStatusResponse>(
			syncOperationsGetSyncStatusOptions({ path: { accountId: "acc-1" } })
				.queryKey,
		)?.syncRequestedAt;
	assert.deepEqual(since(), NOTHING, "one answer is still open");
	/** Ends the open answer by `end`, and lets what follows from it finish. */
	const finish = async (end: () => unknown) => {
		server.openStatus.clear();
		await act(async () => {
			await end();
		});
		await settle();
	};
	return {
		...mail,
		answeredAt,
		since,
		mailIn,
		finish,
		answer: resolve,
		fail: reject,
	};
};
const NOTHING = { lists: 0, threads: 0, sidebars: 0, counts: 0 };
const ONCE = { lists: 1, threads: 1, sidebars: 1, counts: 1 };

test("new mail in two accounts is asked for once, also when their answers come apart", async (t) => {
	const { since, mailIn, finish, answer, round } = await openAnswer(t);
	await finish(answer);
	assert.deepEqual(since(), ONCE, "answers apart");

	mailIn("inbox-1", "inbox-2");
	await round();
	assert.deepEqual(
		since(),
		{ lists: 2, threads: 2, sidebars: 2, counts: 2 },
		"answers together",
	);
});

test("an open answer that fails lets the other account's new mail through", async (t) => {
	const { since, finish, fail } = await openAnswer(t);
	await finish(() => fail(new Error("offline")));
	assert.deepEqual(since(), ONCE);
});

test("an open answer that is cancelled lets the other account's new mail through", async (t) => {
	const { queryClient, since, finish } = await openAnswer(t);
	await finish(() =>
		queryClient.cancelQueries({ queryKey: statusKey("acc-2") }),
	);
	assert.deepEqual(since(), ONCE);
});

test("removing the account of an open answer lets the other's new mail through", async (t) => {
	const { accounts, queryClient, since, finish } = await openAnswer(t);
	await finish(() =>
		queryClient.setQueryData(
			configOptions().queryKey,
			makeConfig(accounts.filter(({ accountId }) => accountId !== "acc-2")),
		),
	);
	assert.deepEqual(since(), ONCE);
});

test("an answer that hangs holds new mail back until the next poll at most", async (t) => {
	const { server, answeredAt, since, mailIn, advance } = await openAnswer(t);
	// The first account gives the same answer again.
	server.requestedAt = answeredAt;
	await advance(FRESHNESS_POLL_MS);
	assert.deepEqual(since(), ONCE, "what the poll before reported");

	mailIn("inbox-1");
	await advance(FRESHNESS_POLL_MS);
	assert.deepEqual(
		since(),
		{ lists: 2, threads: 2, sidebars: 2, counts: 2 },
		"what a later poll reports",
	);
});

test("a next poll that hangs too still asks for the new mail held before it", async (t) => {
	const { accounts, queryClient, server, since, advance } = await openAnswer(t);
	// Only the two accounts that hang, so no other answer can end the wait.
	act(() => {
		queryClient.setQueryData(
			configOptions().queryKey,
			makeConfig(accounts.filter(({ accountId }) => accountId !== "mail-off")),
		);
	});
	server.openStatus.set("acc-1", new Promise(() => {}));
	await advance(FRESHNESS_POLL_MS);
	assert.deepEqual(since(), ONCE);
});

test("leaving the mail view with an answer open still asks for the new mail", async (t) => {
	const { dom, router, since, settle } = await openAnswer(t);
	dom.renderApp(null);
	await settle();
	dom.renderApp(createElement(RouterProvider, { router }));
	await settle();
	assert.deepEqual(since(), ONCE);
});

test("a Refresh asks for the new mail at once, with an answer still open", async (t) => {
	const { server, answeredAt, http, dom, since, mailIn, settle, advance } =
		await openAnswer(t);
	const syncs = http.to("/sync").length;
	// The press reads the first account again and gets the same answer.
	server.requestedAt = answeredAt;
	dom.click(dom.query('[aria-label^="Refresh all accounts"]') as Element);
	await settle();
	assert.ok(http.to("/sync").length > syncs, "the press asks for a sync");
	assert.deepEqual(since(), ONCE, "what was known");

	mailIn("inbox-1");
	await advance(FRESHNESS_POLL_MS);
	assert.deepEqual(
		since(),
		{ lists: 2, threads: 2, sidebars: 2, counts: 2 },
		"what the next answer reports",
	);
});

/** The rows, the sidebar and the unread count asked for since the last call. */
const askedSince = ({
	http,
	loads,
	inboxCounts,
}: Awaited<ReturnType<typeof openMail>>) => {
	const asked = () => [
		http.calls.filter(isList).length,
		loads(),
		inboxCounts(),
	];
	let before = [0, 0, 0];
	return () => {
		const now = asked();
		const [lists, sidebars, counts] = now.map((n, i) => n - before[i]);
		before = now;
		return { lists, sidebars, counts };
	};
};
const ONLY_THE_LIST = { lists: 1, sidebars: 0, counts: 0 };
const ONLY_THE_REST = { lists: 0, sidebars: 1, counts: 1 };

for (const entry of ["/mail/inbox", "/mail/label/label-3"]) {
	for (const outcome of ["answers", "fails", "answers offline"]) {
		test(`${entry} asks for its rows first, and for the sidebar and the count when the list ${outcome}`, async (t) => {
			const offline = outcome === "answers offline";
			t.after(() => onlineManager.setOnline(true));
			const list = Promise.withResolvers<void>();
			const mail = await openMail(t, entry, {
				offline,
				openList: list.promise,
			});
			const asked = askedSince(mail);
			assert.deepEqual(asked(), ONLY_THE_LIST, "the list is open");
			// Mail this browser keeps is answered without a connection.
			act(() => onlineManager.setOnline(!offline));

			mail.server.openList = undefined;
			await act(async () => {
				if (outcome === "fails") list.reject(new Error("refused"));
				else list.resolve();
			});
			await mail.settle();
			assert.deepEqual(asked(), ONLY_THE_REST, `the list ${outcome}`);
			assert.equal(mail.row("work-1"), "Work5");
			assert.equal(mail.row("inbox"), "Unified inbox1");
		});
	}

	test(`${entry} asks for its rows first after new mail, and after a lost connection`, async (t) => {
		t.after(() => onlineManager.setOnline(true));
		const mail = await openMail(t, entry, { offline: true });
		await mail.round();
		const asked = askedSince(mail);
		asked();
		/** Keeps the list open through `change`, then lets it answer. */
		const holding = async (change: () => Promise<void>) => {
			const list = Promise.withResolvers<void>();
			mail.server.openList = list.promise;
			await change();
			assert.deepEqual(asked(), ONLY_THE_LIST, "the list is open");
			mail.server.openList = undefined;
			await act(async () => list.resolve());
			await mail.settle();
			assert.deepEqual(asked(), ONLY_THE_REST, "the list answered");
		};

		await holding(async () => {
			mail.server.folders = mail.server.folders.map((folder) =>
				folder.mailboxId === "inbox-1"
					? { ...folder, highWaterMarkUid: 1, messageCount: 1 }
					: folder,
			);
			await mail.round();
		});
		await mail.round();
		await mail.round();
		await holding(async () => {
			act(() => onlineManager.setOnline(false));
			act(() => onlineManager.setOnline(true));
			await mail.settle();
		});
	});
}
