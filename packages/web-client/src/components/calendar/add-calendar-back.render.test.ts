/** On a phone, Back closes the form that adds a calendar and shows the calendar. */

import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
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

const calendar = "/calendar/day/2026-06-10";
const before = "/settings/appearance";

/** The calendar on a phone, on the browser's own history. */
const openCalendar = async (t: TestContext, panel = "") => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		return { items: [] };
	});
	window.history.replaceState(null, "", before);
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
	await act(() => router.navigate({ href: `${calendar}${panel}` }));

	const form = () => document.querySelector('[role="dialog"] input[type=url]');
	const button = (name: string) =>
		[...document.querySelectorAll<HTMLButtonElement>("button:enabled")].find(
			(candidate) => candidate.textContent?.trim() === name,
		);
	return {
		dom,
		formOpens: () => dom.waitFor(() => form() !== null, "the form", 10_000),
		press: async (name: string) => {
			await dom.waitFor(() => button(name) !== undefined, name, 10_000);
			dom.click(button(name) as Element);
			await dom.flush();
		},
		backClosesForm: async () => {
			act(() => window.history.back());
			await dom.waitFor(() => form() === null, "the form to close");
			await dom.waitFor(() => window.location.hash === "", "the address");
			assert.equal(window.location.pathname, calendar);
		},
	};
};

test("Back closes the form, and a second Back leaves the calendar", async (t) => {
	const { dom, formOpens, backClosesForm } = await openCalendar(
		t,
		"#add-calendar",
	);
	await formOpens();
	await backClosesForm();

	act(() => window.history.back());
	await dom.waitFor(
		() => window.location.pathname === before,
		"the page before the calendar",
	);
});

test("Back closes the form over a typed event and leaves the event", async (t) => {
	const { dom, press, formOpens, backClosesForm } = await openCalendar(t);
	await press("New event");
	dom.type(dom.byLabel("Title"), "Night train");
	await press("Add calendar");
	await formOpens();
	await backClosesForm();

	assert.equal(
		dom.query<HTMLInputElement>('input[aria-label="Title"]')?.value,
		"Night train",
	);
});
