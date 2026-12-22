/** What each view reads for the day its address names, on the real router. */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
	calendarEventOperationsListCalendarEventsQueryKey,
	calendarFreeBusyOperationsListCalendarFreeBusyQueryKey,
	calendarOperationsListCalendarsQueryKey,
	calendarTaskOperationsListCalendarTasksQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { agendaWindows, calendarWindow } from "../../hooks/calendar";
import {
	type CalendarData,
	useCalendarData,
} from "../../hooks/useCalendarData";
import { calendarSearchSchema } from "../../lib/calendar-route";
import { stringifySearch } from "../../lib/search-params";
import { useCalendarAddress } from "../../routing";
import { createDomHarness, type DomHarness } from "../../test-support/dom";

const DATE = "2026-06-10";

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;

let harness: DomHarness | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
});

let data: CalendarData | undefined;

/** The screen's own read, bound to the address as the screen binds it. */
function Reads() {
	data = useCalendarData(useCalendarAddress());
	return null;
}

const testRouter = (path: string): AnyRouter => {
	const rootRoute = createRootRoute({ component: Outlet });
	const viewRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/calendar/$view/$date",
		validateSearch: calendarSearchSchema,
		component: Reads,
	});
	const eventRoute = createRoute({
		getParentRoute: () => viewRoute,
		path: "$calendarObjectId",
		component: Outlet,
	});
	const instanceRoute = createRoute({
		getParentRoute: () => eventRoute,
		path: "$recurrenceId",
		component: Outlet,
	});
	const composerRoute = createRoute({
		getParentRoute: () => viewRoute,
		path: "new",
		component: Outlet,
	});
	const routeTree = rootRoute.addChildren([
		viewRoute.addChildren([
			eventRoute.addChildren([instanceRoute]),
			composerRoute,
		]),
	]);
	return createRouter({
		routeTree,
		// A list of ticked calendars is repeated params, which is how the app
		// spells one and what a hand-written link says.
		stringifySearch,
		history: createMemoryHistory({ initialEntries: [path] }),
	}) as unknown as AnyRouter;
};

/**
 * Every week the agenda can ask for, answered from the cache. A week nobody
 * seeded would fire a real request, and what these cases are about is which
 * weeks get asked for, not what comes back.
 */
const seed = (dom: DomHarness) => {
	dom.queryClient.setQueryData(calendarOperationsListCalendarsQueryKey(), {
		items: [],
	});
	for (const window of agendaWindows(DATE)) {
		dom.queryClient.setQueryData(
			calendarEventOperationsListCalendarEventsQueryKey({ query: window }),
			{ items: [] },
		);
		dom.queryClient.setQueryData(
			calendarFreeBusyOperationsListCalendarFreeBusyQueryKey({
				query: window,
			}),
			{ items: [] },
		);
	}
};

const mount = async (
	view: string,
	prepare: (dom: DomHarness) => Promise<unknown> | void = () => undefined,
): Promise<DomHarness> => {
	const dom = createDomHarness();
	harness = dom;
	seed(dom);
	await prepare(dom);
	const router = testRouter(`/calendar/${view}/${DATE}`);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.flush();
	return dom;
};

describe("the weeks the address asks for", () => {
	it("reads the one week the week view draws", async () => {
		const dom = await mount("week");
		assert.deepEqual(
			eventWindows(dom).map((window) => window.from),
			[calendarWindow("week", DATE).from],
		);
	});

	it("asks the agenda's weeks one request each", async () => {
		const asked = eventWindows(await mount("agenda"));
		assert.deepEqual(
			asked.map((window) => window.from).sort(),
			agendaWindows(DATE)
				.map((window) => window.from)
				.sort(),
		);
		for (const window of asked) {
			const days =
				(Date.parse(window.to) - Date.parse(window.from)) / 86_400_000;
			assert.equal(days, 7, "a read covered more than one week");
		}
	});
});

describe("a task read that failed in another view", () => {
	it("says nothing in the agenda, which lists no tasks", async () => {
		const queryKey = calendarTaskOperationsListCalendarTasksQueryKey({
			query: calendarWindow("agenda", DATE),
		});
		const dom = await mount("agenda", ({ queryClient }) =>
			queryClient.prefetchQuery({
				queryKey,
				queryFn: () => Promise.reject(new Error("refused")),
				retry: false,
			}),
		);
		assert.equal(dom.queryClient.getQueryState(queryKey)?.status, "error");
		assert.equal(data?.error, null);
		data?.retry();
		await dom.flush();
		assert.equal(dom.queryClient.getQueryState(queryKey)?.errorUpdateCount, 1);
	});
});

/** The windows the page currently has `/calendar-events` open on. */
const eventWindows = (dom: DomHarness): { from: string; to: string }[] =>
	dom.queryClient
		.getQueryCache()
		.getAll()
		.filter((query) => query.isActive())
		.map(
			(query) =>
				query.queryKey[0] as {
					_id?: string;
					query?: { from: string; to: string };
				},
		)
		.filter((key) => key?._id === "calendarEventOperationsListCalendarEvents")
		.flatMap((key) => (key.query ? [key.query] : []));
