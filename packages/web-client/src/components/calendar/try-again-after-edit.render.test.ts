/** "Try again" after a failed save sends what the form holds by then. */
import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	calendars,
	roadmap,
	roadmapResource,
	STORY_WEEK,
} from "../../mocks/story-frame/calendar-story-fixtures";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { mockFetch } from "../../test-support/http";

const EVENT = `/calendar-events/${roadmap.calendarObjectId}`;

/** Saves the form at `address`, edits it after the refusal, and tries again. */
const summariesSent = async (t: TestContext, address: string) => {
	const http = mockFetch(({ method, path }) => {
		if (method !== "GET" && path.startsWith("/calendar-events"))
			return Response.json({ message: "The server is busy" }, { status: 503 });
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path === "/calendars") return { items: calendars };
		if (path === "/calendar-events") return { items: [roadmap] };
		if (path === EVENT) return roadmapResource;
		return { items: [] };
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const router = createAppRouter(
		dom.queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [address] }),
	);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));

	const saves = () =>
		http.calls.filter(
			({ method, path }) =>
				method !== "GET" && path.startsWith("/calendar-events"),
		);
	const button = (name: string) =>
		dom.queryAll("button").find((node) => node.textContent?.trim() === name);
	const typeAndPress = async (title: string, name: string) => {
		const before = saves().length;
		dom.type(dom.byLabel("Title"), title);
		await dom.waitFor(() => button(name) !== undefined, name);
		dom.click(button(name) as Element);
		await dom.waitFor(() => saves().length > before, "the save");
	};

	await dom.waitFor(
		() => dom.query('[data-event-sidebar] [aria-label="Title"]') !== null,
		"the form",
		10_000,
	);
	await typeAndPress("Lunch", "Save");
	await dom.waitFor(() => button("Try again") !== undefined, "the refusal");
	await typeAndPress("Dinner", "Try again");
	return saves().map(({ body }) => body?.summary);
};

test("Try again on a new event sends the edited fields", async (t) => {
	assert.deepEqual(await summariesSent(t, `${STORY_WEEK}/new`), [
		"Lunch",
		"Dinner",
	]);
});

test("Try again on a stored event sends the edited fields", async (t) => {
	const address = `${STORY_WEEK}/${roadmap.calendarObjectId}/edit`;
	assert.deepEqual(await summariesSent(t, address), ["Lunch", "Dinner"]);
});
