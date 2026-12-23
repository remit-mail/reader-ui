/** Back never reopens the folder drawer after a pick in it. */

import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../lib/telemetry";
import {
	createAppRouter,
	createDomHarness,
	RouterProvider,
} from "../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";

const { createAppHistory } = await import("./fragment");

const page = "/mail/inbox";
const pick = 'a[href="/mail/flagged"]';

/** The app at `url`, on the browser's own history, which folds two writes of one tick. */
const openApp = async (t: TestContext, url: string) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		return { items: [] };
	});
	window.history.replaceState(null, "", url);
	const history = createAppHistory();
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
	return { dom, history };
};

test("a list comes back without the folder drawer that was left", async (t) => {
	const { dom, history } = await openApp(t, `${page}#nav`);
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

	const seen: string[] = [];
	const { key } = window.history.state;
	const unsubscribe = history.subscribe(({ action }) => seen.push(action.type));
	dom.click(picked() as Element);
	await dom.waitFor(
		() => window.location.pathname !== page,
		"the page that was picked",
	);
	unsubscribe();
	assert.equal(picked(), null, "the drawer stayed open");
	assert.deepEqual(seen, ["PUSH"], "the page that was left loaded again");

	act(() => window.history.back());
	await dom.waitFor(
		() => window.location.pathname === page,
		"the page that was left",
	);
	await dom.flush();
	assert.equal(window.location.hash, "");
	assert.equal(window.history.state.key, key);
	assert.equal(picked(), null, "Back reopened the drawer");
});

test("picking the list that is already open adds no step Back", async (t) => {
	const { dom, history } = await openApp(t, `${page}?q=#nav`);
	const inbox = () =>
		document.querySelector('[role=dialog] a[href="/mail/inbox"]');
	await dom.waitFor(() => inbox() !== null, "the folder drawer", 10_000);

	const seen: string[] = [];
	const unsubscribe = history.subscribe(({ action }) => seen.push(action.type));
	dom.click(inbox() as Element);
	await dom.waitFor(() => window.location.hash === "", "the drawer to close");
	unsubscribe();
	assert.ok(!seen.includes("PUSH"), "the same list was added to the history");
});
