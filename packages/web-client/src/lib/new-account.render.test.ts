/**
 * A new account in the tab that added it, on the app's own mail route. Its first
 * settings are read while the server still looks for its folders, so they can miss
 * its Trash and Archive.
 */

import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { syncOperationsGetSyncStatusQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapCanonicalMailboxRole,
	RemitImapSyncPhase,
} from "@remit/api-http-client/types.gen.ts";
import { act, createElement } from "react";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../test-support/fixtures";
import { httpError, mockFetch } from "../test-support/http";
import { noopTelemetry } from "./telemetry";

const { createShellQueryClient } = await import("../shell/query-client");
const { FRESHNESS_POLL_MS } = await import("./mail-freshness");

const ROLES: RemitImapCanonicalMailboxRole[] = ["Inbox", "Archive", "Trash"];

const A_FEW_SECONDS = 5000;

/** The unified inbox on a phone, with one email of the account. */
const openInbox = async (
	t: TestContext,
	{
		settingsSaw,
		folders,
		lastSyncAt,
		syncPhase = "syncing_others",
		inboxReadAt,
		earlyAnswer = false,
	}: {
		/** The folders the server had when it answered the first settings read. */
		settingsSaw: string[];
		/** Those it has from then on. */
		folders: string[];
		/** When the server first finished looking for folders. */
		lastSyncAt?: number;
		syncPhase?: RemitImapSyncPhase;
		/** When the server last read the inbox. Without it a new account has no mail yet. */
		inboxReadAt?: number;
		/** Whether the account wizard left its first status answer in the cache. */
		earlyAnswer?: boolean;
	},
) => {
	// The list draws the rows that fit, and jsdom gives everything no height.
	t.mock.getter(HTMLElement.prototype, "offsetHeight", () => 800);
	// The status poll runs on an interval; everything else keeps real time.
	t.mock.timers.enable({ apis: ["setInterval"] });
	const server = {
		folders,
		uid: 1,
		settingsFail: false,
		syncPhase,
		inboxReadAt,
		hasMail: !earlyAnswer,
	};
	const status = () => ({
		accountId: "acc-1",
		syncPhase: server.syncPhase,
		mailboxCountTotal: server.folders.length,
		mailboxes: server.folders.map((folder) => ({
			mailboxId: folder,
			fullPath: folder,
			phase: "complete",
			messagesTotal: 1,
			messagesSynced: 1,
			highWaterMarkUid: server.hasMail ? server.uid : 0,
			lastSyncedAt: folder === "Inbox" ? server.inboxReadAt : undefined,
		})),
	});
	const http = mockFetch(({ path, method }) => {
		if (path === "/config") {
			if (server.settingsFail) return httpError(500);
			const first = http.to("/config").length === 1;
			const known = first ? settingsSaw : server.folders;
			return makeConfig([
				makeAccount({
					accountId: "acc-1",
					lastSyncAt: first ? lastSyncAt : Date.now(),
					folderAppointments: ROLES.map((role) =>
						known.includes(role)
							? { role, mailboxId: role, source: "Flagged" }
							: { role, source: "None" },
					),
				}),
			]);
		}
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar(
				server.folders.map((folder) =>
					makeMailbox({
						mailboxId: folder,
						fullPath: folder,
						highWaterMarkUid: server.uid,
					}),
				),
			);
		if (path.endsWith("/sync/status")) return status();
		if (path.endsWith("/sync")) return { triggered: true, requestedAt: 1 };
		if (path === "/threads")
			return {
				items: server.hasMail
					? [makeThreadMessage({ messageId: "msg-1", mailboxId: "Inbox" })]
					: [],
			};
		if (method !== "GET") return { successCount: 1, failureCount: 0 };
		return { items: [] };
	});
	const queryClient = createShellQueryClient(false);
	if (earlyAnswer)
		queryClient.setQueryData(
			syncOperationsGetSyncStatusQueryKey({ path: { accountId: "acc-1" } }),
			status(),
		);
	const dom = createDomHarness({
		queryClient,
		viewportWidth: 390,
		pointer: "coarse",
	});
	t.after(() => {
		dom.close();
		http.restore();
	});
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: ["/mail/inbox"] }),
	);
	const count = (path: string) => http.to(path).length;
	const row = () => dom.query("[data-message-row]");
	const idle = () => queryClient.isFetching() === 0;
	const touch = (type: string, clientX: number) =>
		dom.dispatch(
			row() as Element,
			new PointerEvent(type, {
				bubbles: true,
				isPrimary: true,
				buttons: type === "pointerup" ? 0 : 1,
				pointerType: "touch",
				pointerId: 1,
				clientX,
				clientY: 200,
			}),
		);
	const drag = (by: number) => {
		touch("pointerdown", 200);
		touch("pointermove", 200 + by / 2);
		touch("pointermove", 200 + by);
	};
	const reveals = (by: number, label: string) => {
		drag(by);
		const shown = dom
			.queryAll("button")
			.some(({ textContent }) => textContent === label);
		touch("pointercancel", 200 + by);
		return shown;
	};

	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.waitFor(
		() =>
			(earlyAnswer
				? count("/threads") > 0
				: row() !== null && count("/sync/status") > 0) && idle(),
		"the inbox",
		10_000,
	);
	return {
		dom,
		server,
		count,
		row,
		idle,
		swipes: () => ({
			archive: reveals(150, "Archive"),
			trash: reveals(-150, "Trash"),
		}),
		swipeToTrash: async (meanwhile?: () => Promise<void>) => {
			drag(-150);
			await meanwhile?.();
			touch("pointerup", 50);
		},
		/** Lets the app ask how the sync stands, and waits for the answer. */
		poll: async () => {
			const before = count("/sync/status");
			act(() => t.mock.timers.tick(FRESHNESS_POLL_MS));
			await dom.waitFor(
				() => count("/sync/status") > before && idle(),
				"the status answer",
			);
		},
		/** Lets a few seconds pass, and whatever the app asks for in them. */
		wait: async () => {
			act(() => t.mock.timers.tick(A_FEW_SECONDS));
			await dom.wait(20);
			await dom.waitFor(idle, "the answers");
		},
	};
};

const NONE = { archive: false, trash: false };
const TRASH = { archive: false, trash: true };
const BOTH = { archive: true, trash: true };

test("a new account's mail can go to Trash at once, and to Archive as its folders are found", async (t) => {
	const { dom, server, count, poll, idle, swipes, swipeToTrash } =
		await openInbox(t, { settingsSaw: [], folders: [] });
	assert.deepEqual(swipes(), TRASH);
	assert.equal(count("/config"), 1);

	// The server stores the folders a few at a time.
	server.folders = ["Inbox"];
	await poll();
	await dom.waitFor(
		() => count("/config") === 2 && idle(),
		"the settings with an inbox",
	);
	assert.deepEqual(swipes(), NONE);
	server.folders = ROLES;
	await poll();
	await dom.waitFor(() => swipes().archive, "the swipes");
	assert.deepEqual(swipes(), BOTH);
	assert.equal(count("/config"), 3);

	await swipeToTrash();
	await dom.waitFor(() => count("/messages/delete") === 1, "the delete");
});

test("a swipe to Trash goes on when the new settings come under it", async (t) => {
	const { dom, server, count, poll, idle, swipeToTrash } = await openInbox(t, {
		settingsSaw: [],
		folders: [],
	});
	await swipeToTrash(async () => {
		server.folders = ROLES;
		await poll();
		await dom.waitFor(
			() => count("/config") === 2 && idle(),
			"the settings with every folder",
		);
	});
	await dom.waitFor(() => count("/messages/delete") === 1, "the delete");
});

test("settings that knew only the inbox are read again when the first status answer has every folder", async (t) => {
	const { dom, count, swipes } = await openInbox(t, {
		settingsSaw: ["Inbox"],
		folders: ROLES,
	});
	await dom.waitFor(() => swipes().archive, "the swipes");
	assert.deepEqual(swipes(), BOTH);
	assert.equal(count("/config"), 2);
});

test("the wizard's early answer holds back neither the mail nor the swipes", async (t) => {
	const { server, count, row, swipes, wait } = await openInbox(t, {
		settingsSaw: [],
		folders: [],
		syncPhase: "idle",
		earlyAnswer: true,
	});
	assert.equal(row(), null);

	server.syncPhase = "discovering_mailboxes";
	await wait();
	server.folders = ROLES;
	await wait();
	server.syncPhase = "syncing_inbox";
	await wait();
	Object.assign(server, { hasMail: true, inboxReadAt: Date.now() });
	await wait();
	assert.ok(row(), "the mail");
	assert.deepEqual(swipes(), BOTH);

	const asked = count("/sync/status");
	await wait();
	assert.equal(count("/sync/status"), asked, "the usual pace again");
});

for (const [who, options] of [
	["a known account in a round", { inboxReadAt: 1 }],
	["an account that can't be synced", { syncPhase: "error" }],
	["an account without an inbox", { syncPhase: "complete" }],
] as const)
	test(`${who} is asked how its sync stands once a minute`, async (t) => {
		const { count, wait, poll } = await openInbox(t, {
			settingsSaw: ROLES,
			folders: ROLES,
			lastSyncAt: 1,
			syncPhase: "discovering_mailboxes",
			...options,
		});
		const asked = count("/sync/status");
		await wait();
		assert.equal(count("/sync/status"), asked);
		await poll();
		assert.equal(count("/sync/status"), asked + 1);
	});

test("a known account's settings are read once, also without an Archive folder", async (t) => {
	const folders = ["Inbox", "Trash"];
	const { dom, server, count, poll, idle } = await openInbox(t, {
		settingsSaw: folders,
		folders,
		lastSyncAt: Date.now(),
	});
	await poll();

	// New mail reloads the list in the same step that would reload the settings.
	const lists = count("/threads");
	server.uid = 2;
	await poll();
	await dom.waitFor(() => count("/threads") > lists && idle(), "the new mail");
	assert.equal(count("/config"), 1);
});

test("a failed read of the new settings keeps the mail on screen and can be tried again", async (t) => {
	const { dom, server, poll, row, swipes } = await openInbox(t, {
		settingsSaw: [],
		folders: [],
	});
	server.folders = ROLES;
	server.settingsFail = true;
	await poll();
	await dom.waitFor(
		() => dom.text().includes("Couldn't load your account"),
		"the failure",
	);
	assert.ok(row(), "the mail left the screen");

	server.settingsFail = false;
	dom.click(dom.byText("button", "Try again"));
	await dom.waitFor(() => swipes().archive, "the swipes");
	assert.doesNotMatch(dom.text(), /Couldn't load your account/);
});

test("a failed refresh of the settings leaves a known account its swipes", async (t) => {
	const { dom, server, poll, swipes } = await openInbox(t, {
		settingsSaw: ROLES,
		folders: ROLES,
		lastSyncAt: Date.now(),
	});
	await poll();
	server.folders = [...ROLES, "Work"];
	server.settingsFail = true;
	await poll();
	await dom.waitFor(
		() => dom.text().includes("Couldn't load your account"),
		"the failure",
	);
	assert.deepEqual(swipes(), BOTH);
});
