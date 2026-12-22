/**
 * How often the mail view asks for the sidebar, on the app's own routes and
 * query client: once for the page, and once more for each change to its rows.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { syncOperationsGetSyncStatusQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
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
	const accounts = ["acc-1", "acc-2"].map((accountId) =>
		makeAccount({ accountId, lastSyncAt: Date.now() }),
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
		makeMailbox({
			mailboxId: "inbox-2",
			accountId: "acc-2",
			fullPath: "INBOX",
		}),
	];
	const message = makeThreadMessage({
		messageId: "message-1",
		mailboxId: "inbox-1",
	});
	let failing = false;
	const http = mockFetch(({ path, method, url }) => {
		if (path === "/config") return makeConfig(accounts);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") {
			// The second page holds the folders.
			if (failing && url.includes("continuationToken")) return httpError(500);
			return url.includes("continuationToken")
				? makeSidebar(folders)
				: { ...makeSidebar([], labels), continuationToken: "folders" };
		}
		if (path.endsWith("/sync/status")) return status(path.split("/")[2] ?? "");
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
	const status = (
		accountId: string,
		syncPhase: RemitImapSyncPhase = "complete",
	) => ({
		accountId,
		syncPhase,
		mailboxes: folders
			.filter((folder) => folder.accountId === accountId)
			.map((folder) => ({
				mailboxId: folder.mailboxId,
				fullPath: folder.fullPath,
				phase: "complete",
				messagesTotal: folder.messageCount,
				messagesSynced: folder.messageCount,
				highWaterMarkUid: folder.highWaterMarkUid,
				lastSyncedAt: folder.lastMessageSyncAt || undefined,
			})),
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
	});
	const loads = () =>
		http.to("/sidebar").filter(({ url }) => !url.includes("continuationToken"))
			.length;
	const settle = async () => {
		await dom.wait(50);
		await dom.waitFor(() => queryClient.isFetching() === 0);
	};
	/** One round of both accounts, as the status poll reports it. */
	const round = async (syncPhase?: RemitImapSyncPhase) => {
		act(() => {
			for (const { accountId } of accounts)
				queryClient.setQueryData(
					syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
					status(accountId, syncPhase),
				);
		});
		await settle();
	};

	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.waitFor(() => dom.text().includes("Label 12"));
	await settle();
	assert.equal(loads(), 1, "the page load");
	const labelReads = http.calls.filter(
		({ method, path, url }) =>
			method === "GET" &&
			(/\/(?:labels|mailboxes)$/.test(path) || /labelId=.*unread=/.test(url)),
	);
	assert.deepEqual(labelReads, [], "label counts, label lists, folder lists");
	assert.equal(
		dom.query('a[href$="/label/label-3"]')?.textContent,
		"Label 37",
		"the row carries its unread count",
	);

	await dom.waitFor(
		() => http.to("/messages/flags").length === 1,
		"the open message to be marked read",
		MARK_READ_DELAY_MS + 2000,
	);
	await settle();
	assert.equal(loads(), 2, "a message marked read");

	await round();
	await round("syncing_others");
	await round();
	assert.equal(loads(), 2, "a round that changed no folder");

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

	failing = true;
	folders = folders.map((folder) => ({ ...folder, messageCount: 2 }));
	await round();
	assert.equal(loads(), 5);
	assert.match(dom.text(), /Label 12/, "a failed page keeps the rows shown");
});
