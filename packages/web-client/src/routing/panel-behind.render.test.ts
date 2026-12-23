/** Back never reopens a sheet the reader left by picking something in it. */

import assert from "node:assert/strict";
import { test } from "node:test";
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

const { createBrowserHistory } = await import("@tanstack/react-router");

for (const { path, sheet, pick } of [
	{ path: "/mail/inbox", sheet: "Folders", pick: 'a[href="/mail/flagged"]' },
	{
		path: "/calendar/day/2026-06-10",
		sheet: "Calendars",
		pick: 'button[data-day="6/17/2026"]',
	},
]) {
	test(`${path} comes back without the sheet that was left`, async (t) => {
		const http = mockFetch(({ path }) => {
			if (path === "/config")
				return makeConfig([
					makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
				]);
			if (path === "/settings") return makeUserSettings();
			if (path === "/sidebar") return makeSidebar([]);
			return { items: [] };
		});
		window.history.replaceState(null, "", `${path}#nav`);
		// The browser's own history, which folds two writes of one tick.
		const history = createBrowserHistory();
		const dom = createDomHarness({ viewportWidth: 390, pointer: "coarse" });
		t.after(() => {
			dom.close();
			history.destroy();
			http.restore();
		});
		const router = createAppRouter(dom.queryClient, noopTelemetry, history);
		await router.load();
		dom.renderApp(createElement(RouterProvider, { router }));
		const picked = () => document.querySelector(pick);
		await dom.waitFor(() => picked() !== null, `the ${sheet} sheet`, 10_000);

		const link = picked();
		if (link?.tagName === "A") {
			// The new tab is the browser's part, which jsdom does not have.
			document.addEventListener("click", (event) => event.preventDefault(), {
				once: true,
			});
			dom.dispatch(
				link,
				new MouseEvent("click", {
					bubbles: true,
					cancelable: true,
					ctrlKey: true,
				}),
			);
			await dom.flush();
			assert.equal(window.location.hash, "#nav", "a new tab closed the sheet");
		}

		const seen: string[] = [];
		const { key } = window.history.state;
		const unsubscribe = history.subscribe(({ action }) =>
			seen.push(action.type),
		);
		dom.click(picked() as Element);
		await dom.waitFor(
			() => window.location.pathname !== path,
			"the page that was picked",
		);
		unsubscribe();
		assert.equal(picked(), null, "the sheet stayed open");
		assert.deepEqual(seen, ["PUSH"], "the page that was left loaded again");

		act(() => window.history.back());
		await dom.waitFor(
			() => window.location.pathname === path,
			"the page that was left",
		);
		await dom.flush();
		assert.equal(window.location.hash, "");
		assert.equal(window.history.state.key, key);
		assert.equal(picked(), null, "Back reopened the sheet");
	});
}
