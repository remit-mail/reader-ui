/** Back never reopens the folder drawer after a pick in it. */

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

const page = "/mail/inbox";
const pick = 'a[href="/mail/flagged"]';

/** Where the page is in the history, as the router counts it. */
const step = (): number => window.history.state.__TSR_index;

/** The app at `url`, on the browser's own history, which folds two writes of one tick. */
const openApp = async (t: TestContext, url: string) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: "mbx-inbox", fullPath: "INBOX" }),
			]);
		if (path === "/mailboxes/mbx-inbox/threads")
			return {
				items: [
					makeThreadMessage({
						messageId: "msg-1",
						threadId: "thread-1",
						mailboxId: "mbx-inbox",
					}),
				],
			};
		return { items: [] };
	});
	window.history.replaceState(null, "", url);
	const history = createBrowserHistory();
	const dom = createDomHarness({
		viewportWidth: 390,
		pointer: "coarse",
	});
	t.after(() => {
		dom.close();
		history.destroy();
		http.restore();
	});
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	return { dom };
};

test("a list comes back without the folder drawer that was left", async (t) => {
	const { dom } = await openApp(t, `${page}?q=report#nav`);
	const picked = () => document.querySelector(pick);
	await dom.waitFor(() => picked() !== null, "the folder drawer", 10_000);

	// The new tab is the browser's part, which jsdom does not have.
	document.addEventListener("click", (event) => event.preventDefault(), {
		once: true,
	});
	dom.dispatch(
		picked() as Element,
		new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }),
	);
	await dom.flush();
	assert.equal(window.location.hash, "#nav", "a new tab closed the drawer");
	assert.equal(window.location.search, "?q=report", "it cleared the search");

	const before = step();
	dom.click(picked() as Element);
	await dom.waitFor(
		() => window.location.pathname !== page,
		"the page that was picked",
	);
	assert.equal(picked(), null, "the drawer stayed open");
	assert.equal(step(), before + 1);

	act(() => window.history.back());
	await dom.waitFor(
		() => window.location.pathname === page,
		"the page that was left",
	);
	await dom.flush();
	assert.equal(window.location.hash, "");
	assert.equal(window.location.search, "?q=report", "Back lost the search");
	assert.equal(picked(), null, "Back reopened the drawer");
});

test("picking the list that is already open adds no step Back", async (t) => {
	const { dom } = await openApp(t, `${page}?q=report#nav`);
	const inbox = () =>
		document.querySelector('[role=dialog] a[href="/mail/inbox"]');
	await dom.waitFor(() => inbox() !== null, "the folder drawer", 10_000);

	const before = step();
	dom.click(inbox() as Element);
	await dom.waitFor(() => window.location.hash === "", "the drawer to close");
	await dom.flush();
	assert.equal(window.location.search, "");
	assert.equal(step(), before, "the same list became a step");
});

for (const { name, link, arrived } of [
	{ name: "another folder", link: pick, arrived: "/mail/flagged" },
	{
		name: "the settings",
		link: 'a[href="/settings/accounts"]',
		arrived: "/settings/accounts",
	},
	{
		name: "the open folder",
		link: '[role=dialog] a[href="/mail/mbx-inbox"]',
		arrived: undefined,
	},
])
	test(`with a message selected, ${name} leaves no drawer behind`, async (t) => {
		// The list draws the rows that fit, and jsdom gives everything no height.
		t.mock.getter(HTMLElement.prototype, "offsetHeight", () => 800);
		const { dom } = await openApp(t, "/mail/mbx-inbox");
		await dom.waitFor(
			() => document.querySelector("[data-message-id=msg-1]") !== null,
			"the message",
			10_000,
		);
		dom.click(document.querySelector("label [role=checkbox]") as Element);
		await dom.waitFor(
			() => dom.text().includes("Deselect all"),
			"the selection",
		);
		dom.click(
			[...document.querySelectorAll("nav button")].find(
				({ textContent }) => textContent === "Mail",
			) as Element,
		);
		const picked = () => document.querySelector(link);
		await dom.waitFor(() => picked() !== null, "the folder drawer");
		const before = step();
		dom.click(picked() as Element);
		await dom.waitFor(
			() =>
				window.location.hash === "" &&
				window.location.pathname === (arrived ?? "/mail/mbx-inbox"),
			"the page that was picked",
		);
		await dom.flush();
		assert.equal(window.location.hash, "");
		assert.equal(step(), arrived ? before + 1 : before);
		if (!arrived) return;

		act(() => window.history.back());
		await dom.waitFor(
			() => window.location.pathname === "/mail/mbx-inbox",
			"the page that was left",
		);
		assert.equal(window.location.hash, "");
	});
