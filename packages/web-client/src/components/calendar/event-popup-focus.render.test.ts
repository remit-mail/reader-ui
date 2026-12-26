/** An open event keeps the focus where it is while the calendars are read again. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarOperationsListCalendarsQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { act, createElement } from "react";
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

test("reading the calendars again leaves the focus in an open event", async (t) => {
	const eventId = roadmap.calendarObjectId;
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path === "/calendars") return { items: calendars };
		if (path === "/calendar-events") return { items: [roadmap] };
		if (path === `/calendar-events/${eventId}`) return roadmapResource;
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
		createMemoryHistory({ initialEntries: [`${STORY_WEEK}/${eventId}`] }),
	);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	const remove = () =>
		document.querySelector<HTMLButtonElement>('button[aria-label="Delete"]');
	await dom.waitFor(() => remove() !== null, "the open event", 10_000);
	act(() => remove()?.focus());

	dom.queryClient.setQueryData(calendarOperationsListCalendarsQueryKey(), {
		items: calendars.map((calendar) => ({ ...calendar, updatedAt: 1 })),
	});
	await dom.wait(10);
	assert.equal(document.activeElement?.getAttribute("aria-label"), "Delete");
});
