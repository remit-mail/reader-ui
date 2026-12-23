/** A typed event stays through the browser's own Back and Forward. */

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
	makeSidebar,
	makeUserSettings,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";

const week = "/calendar/week/2026-06-10";

/** Where the page is in the history, as the router counts it. */
const step = (): number => window.history.state.__TSR_index;

/** The week on the browser's own history. No calendar accepts new events. */
const openWeek = async (t: TestContext) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		return { items: [] };
	});
	window.history.replaceState(null, "", week);
	const history = createBrowserHistory();
	const dom = createDomHarness({ viewportWidth: 900 });
	t.after(() => {
		dom.close();
		history.destroy();
		http.restore();
	});
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));

	const named = (name: string) =>
		[...document.querySelectorAll<HTMLElement>("button, a")].find(
			(control) =>
				(control.getAttribute("aria-label") ?? control.textContent)?.trim() ===
				name,
		);
	const press = async (name: string) => {
		await dom.waitFor(() => named(name) !== undefined, name, 10_000);
		dom.click(named(name) as Element);
		await dom.flush();
	};
	const title = () => dom.query<HTMLInputElement>('input[aria-label="Title"]');
	return {
		dom,
		press,
		title,
		typeEvent: async () => {
			await press("New event");
			await dom.waitFor(() => title() !== null, "the card");
			dom.type(dom.byLabel("Title"), "Night train");
		},
		go: (steps: number) => act(() => window.history.go(steps)),
		asks: () =>
			dom.waitFor(() => named("Keep editing") !== undefined, "the question"),
		arrives: (path: string) =>
			dom.waitFor(() => window.location.pathname === path, path, 10_000),
	};
};

test("Keep editing after Forward stays on the card's own entry", async (t) => {
	const app = await openWeek(t);
	await app.press("Mail");
	await app.arrives("/mail/inbox");
	app.go(-1);
	await app.arrives(week);
	const entry = step();
	await app.typeEvent();

	for (const time of ["first", "second"]) {
		app.go(1);
		await app.asks();
		await app.press("Keep editing");
		await app.arrives(week);
		assert.equal(step(), entry, `the ${time} time`);
		assert.equal(app.title()?.value, "Night train");
	}

	app.go(1);
	await app.asks();
	await app.press("Discard");
	await app.arrives("/mail/inbox");
	await app.dom.waitFor(() => app.title() === null, "the card to go");
});

test("Forward to the full form asks before it replaces the card", async (t) => {
	const app = await openWeek(t);
	await app.press("New event");
	await app.press("More options");
	await app.arrives(`${week}/new`);
	await app.press("Cancel");
	await app.arrives(week);
	await app.typeEvent();

	app.go(1);
	await app.asks();
	await app.press("Keep editing");
	await app.arrives(week);
	assert.equal(app.title()?.value, "Night train");

	await app.press("More options");
	await app.arrives(`${week}/new`);
	await app.dom.waitFor(
		() => app.dom.query("[data-event-sidebar]") !== null,
		"the full form",
	);
	assert.equal(app.title()?.value, "Night train");
});

test("the way to the calendar settings asks as well", async (t) => {
	const app = await openWeek(t);
	await app.typeEvent();
	await app.press("Calendar settings");
	await app.asks();
	assert.equal(window.location.pathname, week);
	await app.press("Discard");
	await app.arrives("/settings/calendars");
});
