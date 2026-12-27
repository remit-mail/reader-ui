/**
 * `#` in the unified inbox on a desktop deletes the email under the cursor and
 * leaves the cursor on the next one, so another `#` deletes that one (#228).
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import type { DomHarness, DomOptions } from "../../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import {
	describedMessage,
	settle,
} from "../../test-support/intelligence-surface";

const INBOX = "mbx-inbox";
const TRASH = "mbx-trash";

const account = makeAccount({
	accountId: "acc-1",
	lastSyncAt: Date.now(),
	folderAppointments: [
		{ role: "Trash", source: "Appointed", mailboxId: TRASH },
	],
});

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
let listFails = false;

afterEach(() => {
	listFails = false;
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const mountInbox = async (
	mailboxOf: Record<string, string>,
	options: DomOptions = { viewportWidth: 1400 },
) => {
	const deleted: string[] = [];
	const rows = Object.entries(mailboxOf).map(([messageId, mailboxId]) =>
		makeThreadMessage({
			messageId,
			threadId: `thread-${messageId}`,
			accountId: account.accountId,
			mailboxId,
			isRead: true,
		}),
	);
	http = mockFetch(({ path, body }) => {
		if (path === "/config") return makeConfig([account]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: INBOX, fullPath: "INBOX" }),
				makeMailbox({ mailboxId: TRASH, fullPath: "Trash" }),
			]);
		if (path.endsWith("/messages/delete")) {
			const { messageIds } = body as { messageIds: string[] };
			deleted.push(...messageIds);
			return { successCount: messageIds.length, failureCount: 0 };
		}
		const left = rows.filter((row) => !deleted.includes(row.messageId));
		const opened = /\/threads\/([^/]+)\/messages$/.exec(path)?.[1];
		if (opened)
			return { items: left.filter(({ threadId }) => threadId === opened) };
		if (path.includes("/messages/")) return describedMessage;
		if (path.includes("/threads"))
			return listFails ? httpError(500) : { items: left };
		return { items: [] };
	});

	const mounted = createDomHarness(options);
	harness = mounted;
	const router = createAppRouter(
		mounted.queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: ["/mail/inbox"] }),
	);
	await router.load();
	mounted.renderApp(createElement(RouterProvider, { router }));
	await mounted.waitFor(
		() => listed(mounted).length === rows.length,
		"the rows",
		10_000,
	);
	return { mounted, deleted, router };
};

const listed = (mounted: DomHarness) =>
	mounted
		.queryAll("[data-message-id]")
		.map((row) => row.getAttribute("data-message-id"));

/** The row that has the keyboard. */
const cursor = (mounted: DomHarness) =>
	mounted.window.document.activeElement?.getAttribute("data-message-id");

const press = async (mounted: DomHarness, key: string): Promise<void> => {
	mounted.dispatch(
		mounted.window.document.activeElement ?? mounted.window,
		new mounted.window.KeyboardEvent("keydown", { key, bubbles: true }),
	);
	await settle(mounted);
};

const isListed = (mounted: DomHarness, ...ids: string[]) =>
	listed(mounted).join() === ids.join();

describe("# in the unified inbox", () => {
	it("moves the cursor to the next email, and another # deletes that one", async () => {
		const { mounted, deleted, router } = await mountInbox({
			"msg-1": INBOX,
			"msg-2": INBOX,
			"msg-3": INBOX,
			"msg-4": INBOX,
		});
		await press(mounted, "j");
		await press(mounted, "j");
		await mounted.waitFor(
			() => router.state.location.pathname.endsWith("msg-2"),
			"the email under the cursor to open",
		);

		await press(mounted, "#");
		await mounted.waitFor(
			() => isListed(mounted, "msg-1", "msg-3", "msg-4"),
			"the deleted email to leave",
		);
		assert.equal(cursor(mounted), "msg-3");

		await press(mounted, "#");
		await mounted.waitFor(
			() => isListed(mounted, "msg-1", "msg-4"),
			"the next email to leave",
		);
		assert.equal(cursor(mounted), "msg-4");

		// Nothing is below the last one, so the cursor goes up.
		await press(mounted, "#");
		await mounted.waitFor(
			() => isListed(mounted, "msg-1"),
			"the last email to leave",
		);
		assert.equal(cursor(mounted), "msg-1");
		assert.deepEqual(deleted, ["msg-2", "msg-3", "msg-4"]);
	});

	it("moves the cursor after the question about erasing mail in Trash", async () => {
		const { mounted, deleted } = await mountInbox({
			"msg-1": TRASH,
			"msg-2": INBOX,
			"msg-3": INBOX,
		});
		await press(mounted, "j");
		await press(mounted, "#");
		assert.deepEqual(deleted, [], "it erased mail without asking");

		mounted.click(mounted.byText("button", "Delete permanently"));
		await mounted.waitFor(
			() => isListed(mounted, "msg-2", "msg-3"),
			"the erased email to leave",
		);
		await settle(mounted);
		assert.equal(cursor(mounted), "msg-2");

		await press(mounted, "#");
		await mounted.waitFor(() => isListed(mounted, "msg-3"), "the next one");
		assert.deepEqual(deleted, ["msg-1", "msg-2"]);
	});

	it("acts on no hidden email while an error has taken the place of the rows", async () => {
		const { mounted, deleted, router } = await mountInbox({
			"msg-1": INBOX,
			"msg-2": INBOX,
		});
		await press(mounted, "j");
		listFails = true;
		await press(mounted, "#");
		await mounted.waitFor(
			() => mounted.text().includes("Couldn't load messages"),
			"the list to fail",
		);
		const changes = () =>
			http?.calls.filter(({ method }) => method !== "GET").length;
		const before = changes();

		for (const key of ["#", "s", "u", "r"]) await press(mounted, key);
		await mounted.wait(200);
		assert.deepEqual(deleted, ["msg-1"]);
		assert.equal(changes(), before, "a key changed an email out of sight");
		assert.equal(router.state.location.pathname, "/mail/inbox");
	});

	it("deletes the open email on a phone, not the one it was opened from", async () => {
		const { mounted, deleted, router } = await mountInbox(
			{ "msg-1": INBOX, "msg-2": INBOX },
			{ viewportWidth: 420, pointer: "coarse", orientation: "portrait" },
		);
		await press(mounted, "j");
		await press(mounted, "Enter");
		await mounted.waitFor(
			() => router.state.location.pathname.endsWith("msg-1"),
			"the first email to open",
		);
		// Where a swipe to the neighbour leads.
		router.history.replace("/mail/inbox/thread-msg-2/msg-2");
		await mounted.waitFor(
			() => router.state.location.pathname.endsWith("msg-2"),
			"the second email to open",
		);
		await settle(mounted);

		await press(mounted, "#");
		await mounted.waitFor(() => deleted.length > 0, "a delete");
		assert.deepEqual(deleted, ["msg-2"]);
	});
});
