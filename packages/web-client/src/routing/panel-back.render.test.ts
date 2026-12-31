/** On a phone, Back closes a panel that fills the screen and stays on its page. */

import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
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
import { mockFetch } from "../test-support/http";
import {
	describedMessage,
	MESSAGE_ID,
	THREAD_ID,
} from "../test-support/intelligence-surface";

const MAILBOX_ID = "mailbox-1";
const before = "/calendar/day/2026-06-10";
const email = `/mail/${MAILBOX_ID}/${THREAD_ID}/${MESSAGE_ID}`;
const settings = "/settings/accounts";

const account = makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() });
const row = makeThreadMessage({
	messageId: MESSAGE_ID,
	threadId: THREAD_ID,
	mailboxId: MAILBOX_ID,
	subject: "Your parcel could not be delivered",
	isRead: true,
});

/** The account has no Trash yet, so the app asks which folder it is. */
const noTrash = () =>
	new Response(
		JSON.stringify({
			status: 409,
			code: "folder_role_unresolved",
			message: "No Trash",
			details: { reason: "none", role: "Trash", accountId: "acc-1" },
		}),
		{ status: 409, headers: { "content-type": "application/json" } },
	);

/** `page` on the browser's own history. `isFirstPage`: nothing of the app is before it in the tab. */
const openPage = async (
	t: TestContext,
	page: string,
	{ isFirstPage = false, viewportWidth = 390 } = {},
) => {
	const http = mockFetch(({ path }) => {
		if (path.endsWith("/messages/delete")) return noTrash();
		if (path === "/config") return makeConfig([account]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({
					mailboxId: MAILBOX_ID,
					accountId: account.accountId,
					fullPath: "INBOX",
				}),
			]);
		if (path.endsWith(`/threads/${THREAD_ID}/messages`))
			return { items: [row] };
		if (path.includes("/messages/")) return describedMessage;
		if (path.includes("/threads")) return { items: [row] };
		return { items: [] };
	});
	window.history.replaceState(null, "", isFirstPage ? page : before);
	const history = createBrowserHistory();
	const dom = createDomHarness({ viewportWidth, pointer: "coarse" });
	t.after(() => {
		dom.close();
		history.destroy();
		http.restore();
	});
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	if (!isFirstPage) await act(() => router.navigate({ href: page }));

	const isOpen = (title: string) =>
		dom.query(`[role="dialog"][aria-label="${title}"]`) !== null;
	const back = () => act(() => window.history.back());
	return {
		dom,
		back,
		opens: (title: string) =>
			dom.waitFor(() => isOpen(title), `${title} to open`, 10_000),
		press: async (label: string) => {
			const button = () => dom.query(`button[aria-label="${label}"]`);
			await dom.waitFor(() => button() !== null, label, 10_000);
			dom.click(button() as Element);
		},
		backCloses: async (title: string) => {
			back();
			await dom.waitFor(() => !isOpen(title), `${title} to close`);
			await dom.waitFor(() => window.location.hash === "", "the address");
			await dom.wait(50);
			assert.equal(isOpen(title), false);
			assert.equal(window.location.pathname, page.split("#")[0]);
		},
		leaves: async () => {
			back();
			await dom.waitFor(
				() => window.location.pathname === before,
				"the page before",
			);
		},
	};
};

test("Back closes the message details, and a second Back leaves the email", async (t) => {
	const { opens, backCloses, leaves } = await openPage(
		t,
		`${email}#intelligence`,
	);
	await opens("Message details");
	await backCloses("Message details");
	await leaves();
});

test("Back closes the message details on the first page of a tab", async (t) => {
	const { opens, backCloses } = await openPage(t, `${email}#intelligence`, {
		isFirstPage: true,
	});
	await opens("Message details");
	await backCloses("Message details");
	assert.equal(window.history.state.__TSR_index, 0);
});

test("on a desktop, Back leaves the email and its details", async (t) => {
	const { opens, leaves } = await openPage(t, `${email}#intelligence`, {
		viewportWidth: 1400,
	});
	await opens("Message details");
	await leaves();
});

for (const isFirstPage of [false, true])
	test(`Back closes a panel the address doesn't hold${isFirstPage ? " on the first page of a tab" : ""}`, async (t) => {
		const { press, opens, backCloses, leaves } = await openPage(t, settings, {
			isFirstPage,
		});
		await press("About Accounts");
		await opens("About Accounts");
		await backCloses("About Accounts");
		if (isFirstPage) assert.equal(window.history.state.__TSR_index, 0);
		else await leaves();
	});

test("Back leaves a new message, which has an address of its own", async (t) => {
	const { opens, leaves } = await openPage(t, "/mail/inbox/compose");
	await opens("New message");
	await leaves();
});

test("Back closes the question over a run on ticked emails, and leaves the run", async (t) => {
	const { dom, press, back } = await openPage(t, "/mail/inbox");
	const pressText = async (pattern: RegExp) => {
		const button = () =>
			dom
				.queryAll<HTMLButtonElement>("button:enabled")
				.find(({ textContent }) => pattern.test(textContent ?? ""));
		await dom.waitFor(() => button() !== undefined, `${pattern}`, 10_000);
		dom.click(button() as Element);
		await dom.flush();
	};
	await pressText(/^Select$/);
	dom.click(dom.queryAll('[role="checkbox"]').at(-1) as Element);
	await press("Move selected messages to Trash");
	await pressText(/^This message/);
	await pressText(/^Continue$/);
	await dom.waitFor(() => window.location.search.includes("review"), "Review");
	await pressText(/^Delete$/);
	const dialogs = () =>
		dom
			.queryAll('[role="dialog"]')
			.map((dialog) => dialog.getAttribute("aria-label"));
	await dom.waitFor(() => dialogs().length === 2, "the question", 10_000);
	assert.deepEqual(dialogs(), ["Delete", "No folder is set as Trash"]);

	back();
	await dom.waitFor(() => dialogs().length === 1, "the question to close");
	await dom.wait(50);
	assert.deepEqual(dialogs(), ["Delete"]);
	assert.equal(window.location.search, "?wizard=run");
});
