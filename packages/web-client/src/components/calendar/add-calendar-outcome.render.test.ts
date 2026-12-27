/** What was typed to add a calendar, and how the adding ended, reach somebody who left the form. */

import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { act, createElement } from "react";
import { REFUSAL_READ_AFTER } from "../../hooks/calendar/useAddCalendarAttempt";
import { canUpdate } from "../../lib/pwa-update";
import { noopTelemetry } from "../../lib/telemetry";
import { clearTypedCalendar } from "../../lib/typed-calendar";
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
import { httpError, mockFetch } from "../../test-support/http";

const calendar = "/calendar/week/2026-06-10";
const settings = "/settings/calendars";
const elsewhere = "/settings/appearance";
const url = "https://calendar.example/rowing/basic.ics";

/** The app on a desktop. `answer` is what adding a calendar gets. */
const openApp = async (t: TestContext, page: string) => {
	let answer = (_response: unknown) => {};
	const http = mockFetch(({ path, method }) => {
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path === "/calendars" && method === "POST")
			return new Promise((resolve) => {
				answer = resolve;
			});
		return { items: [] };
	});
	window.history.replaceState(null, "", page);
	const history = createBrowserHistory();
	const dom = createDomHarness({ viewportWidth: 1280 });
	t.after(() => {
		dom.close();
		history.destroy();
		http.restore();
		clearTypedCalendar();
	});
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));

	const address = () => dom.query<HTMLInputElement>("input[type=url]");
	const button = (name: string) =>
		dom
			.queryAll<HTMLButtonElement>("button:enabled")
			.find((it) => (it.getAttribute("aria-label") ?? it.textContent) === name);
	const press = async (name: string) => {
		await dom.waitFor(() => button(name) !== undefined, name, 10_000);
		dom.click(button(name) as Element);
		await dom.flush();
	};
	return {
		dom,
		address,
		press,
		goTo: (href: string) => act(() => router.navigate({ href })),
		openForm: async () => {
			await press("Add calendar");
			await dom.waitFor(() => address() !== null, "the form");
		},
		/** Types a calendar and sends it. */
		add: async () => {
			await dom.waitFor(() => address() !== null, "the form", 10_000);
			const form = address()?.form as HTMLFormElement;
			dom.type(address() as Element, url);
			dom.type(form.querySelector("input:not([type])") as Element, "Rowing");
			dom.dispatch(
				form,
				new Event("submit", { bubbles: true, cancelable: true }),
			);
			await dom.waitFor(
				() => http.to("/calendars").some(({ method }) => method === "POST"),
				"the request",
			);
		},
		refuse: async () => {
			answer(httpError(400));
			await dom.wait(20);
		},
		refused: () => dom.text().includes("The calendar was not added."),
	};
};

test("what was typed is there when the form opens again, and nowhere else", async (t) => {
	const { dom, address, press, openForm, goTo } = await openApp(t, calendar);
	await openForm();
	dom.type(address() as Element, url);
	await press("Close");
	await dom.waitFor(() => address() === null, "the form to close");
	assert.ok(canUpdate(), "a closed form holds no update back");
	await goTo(elsewhere);
	await goTo(calendar);
	await openForm();

	assert.equal(address()?.value, url);
	assert.ok(!canUpdate());
	const written = JSON.stringify([
		window.location.href,
		window.history.state,
		{ ...localStorage },
		{ ...sessionStorage },
	]);
	assert.ok(!written.includes("rowing"), written);
});

test("a refusal opens the form once, without taking the keys or the press meant for the calendar", async (t) => {
	const app = await openApp(t, calendar);
	const { dom, address, press, openForm, goTo } = app;
	await openForm();
	await app.add();
	await press("Close");
	await dom.waitFor(() => address() === null, "the form to close");

	await app.refuse();
	await dom.waitFor(app.refused, "the refusal");
	assert.ok(document.activeElement !== address());
	await press("Close the panel");
	assert.ok(app.refused(), "nobody could have read it yet");

	await dom.wait(REFUSAL_READ_AFTER);
	await goTo(elsewhere);
	await goTo(calendar);
	await openForm();
	assert.equal(address()?.value, url);
	assert.ok(!app.refused(), "it was read");
	await press("Close");
	await dom.waitFor(() => address() === null, "the form to close");
});

test("Settings says how the adding ended to somebody who left it meanwhile", async (t) => {
	const app = await openApp(t, settings);
	await app.add();
	await app.goTo(elsewhere);
	assert.ok(!canUpdate(), "the address is being read");
	await app.refuse();
	assert.ok(canUpdate());
	await app.goTo(settings);
	await app.dom.waitFor(app.refused, "the refusal");
	assert.equal(app.address()?.value, url);

	await app.dom.wait(REFUSAL_READ_AFTER);
	await app.goTo(calendar);
	await app.dom.wait(20);
	assert.ok(!app.refused(), "it was read in Settings");
	assert.ok(app.address() === null);
});
