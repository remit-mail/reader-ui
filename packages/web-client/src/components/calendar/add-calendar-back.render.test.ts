/** On a phone, Back closes the form that adds a calendar and shows the calendar. */

import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { mockFetch } from "../../test-support/http";

test("Back closes the form, and a second Back leaves the calendar", async (t) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		return { items: [] };
	});
	const calendar = "/calendar/day/2026-06-10";
	window.history.replaceState(null, "", "/settings/appearance");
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
	const form = () => document.querySelector('[role="dialog"] input[type=url]');
	await act(() => router.navigate({ href: `${calendar}#add-calendar` }));
	await dom.waitFor(() => form() !== null, "the form", 10_000);

	act(() => window.history.back());
	await dom.waitFor(() => form() === null, "the form to close");
	await dom.waitFor(() => window.location.hash === "", "the address to follow");
	assert.equal(window.location.pathname, calendar);

	act(() => window.history.back());
	await dom.waitFor(
		() => window.location.pathname === "/settings/appearance",
		"the page before the calendar",
	);
});
