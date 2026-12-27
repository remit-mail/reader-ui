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

/**
 * The calendar on a phone, on the browser's own history. `calendars` answers the
 * listing. `isFirstPage`: nothing of the app is before it in the tab.
 */
const openCalendar = async (
	t: TestContext,
	{
		panel = "",
		isFirstPage = false,
		calendars = (): unknown => ({ items: [] }),
	} = {},
) => {
	const http = mockFetch(({ path }) => {
		if (path === "/calendars") return calendars();
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		return { items: [] };
	});
	const opened = `${calendar}${panel}`;
	window.history.replaceState(null, "", isFirstPage ? opened : before);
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
	if (!isFirstPage) await act(() => router.navigate({ href: opened }));

	const form = () => document.querySelector('[role="dialog"] input[type=url]');
	const button = (name: string) =>
		[...document.querySelectorAll<HTMLButtonElement>("button:enabled")].find(
			(candidate) =>
				(candidate.getAttribute("aria-label") ??
					candidate.textContent?.trim()) === name,
		);
	return {
		dom,
		formOpens: () => dom.waitFor(() => form() !== null, "the form", 10_000),
		press: async (name: string) => {
			await dom.waitFor(() => button(name) !== undefined, name, 10_000);
			dom.click(button(name) as Element);
			await dom.flush();
		},
		backClosesForm: async (page = calendar) => {
			act(() => window.history.back());
			await dom.waitFor(() => form() === null, "the form to close");
			await dom.waitFor(() => window.location.hash === "", "the address");
			assert.equal(window.location.pathname, page);
		},
	};
};

test("Back closes the form, and a second Back leaves the calendar", async (t) => {
	const { dom, formOpens, backClosesForm } = await openCalendar(t, {
		panel: "#add-calendar",
	});
	await formOpens();
	await backClosesForm();

	act(() => window.history.back());
	await dom.waitFor(
		() => window.location.pathname === before,
		"the page before the calendar",
	);
});

for (const [where, page] of [
	["the sheet", calendar],
	["the full form", `${calendar}/new`],
])
	test(`Back closes the form over an event typed in ${where} and leaves the event`, async (t) => {
		const { dom, press, formOpens, backClosesForm } = await openCalendar(t);
		await press("New event");
		if (page !== calendar) await press("More options");
		await dom.waitFor(() => window.location.pathname === page, where);
		const title = () => dom.query<HTMLInputElement>('[aria-label="Title"]');
		await dom.waitFor(() => title() !== null, "the title");
		dom.type(title() as Element, "Night train");
		await press("Add calendar");
		await formOpens();
		await backClosesForm(page);

		assert.equal(title()?.value, "Night train");
		assert.ok(!dom.text().includes("Discard"));
	});

for (const [how, panel] of [
	["opened there", ""],
	["in the address already", "#add-calendar"],
])
	test(`Back closes the form on the first page of a tab, ${how}`, async (t) => {
		const { press, formOpens, backClosesForm } = await openCalendar(t, {
			panel,
			isFirstPage: true,
		});
		if (panel === "") await press("Add calendar");
		await formOpens();
		await backClosesForm();
		assert.equal(window.history.state.__TSR_index, 0);
	});

test("Back closes the event while the form still waits for the calendars", async (t) => {
	const { dom, press } = await openCalendar(t, {
		panel: "#add-calendar",
		calendars: () => new Promise(() => undefined),
	});
	await press("New event");
	const title = () => dom.query('input[aria-label="Title"]');
	assert.ok(title() !== null);

	act(() => window.history.back());
	await dom.waitFor(() => title() === null, "the event to close");
	await dom.waitFor(
		() => window.location.pathname === calendar,
		"the calendar to stay",
	);
});
