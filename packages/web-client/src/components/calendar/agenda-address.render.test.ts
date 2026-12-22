/** The agenda and the address, on the real router. */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
	calendarEventOperationsListCalendarEventsQueryKey,
	calendarFreeBusyOperationsListCalendarFreeBusyQueryKey,
	calendarOperationsListCalendarsQueryKey,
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
import { act, createElement, type ReactNode } from "react";
import { agendaWindows, calendarWindow } from "../../hooks/calendar";
import { useCalendarData } from "../../hooks/useCalendarData";
import {
	calendarSearchSchema,
	calendarViewMountsAgenda,
} from "../../lib/calendar-route";
import { stringifySearch } from "../../lib/search-params";
import { useCalendarAddress, useCalendarNavigation } from "../../routing";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { AgendaView } from "./AgendaView";

const DATE = "2026-06-10";
const WORK = "cal_work";
const HOME = "cal_home";

const TO_WEEK = "to week";

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;

let harness: DomHarness | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
});

/** The zoom switch's own binding, beside the agenda the route mounts. */
function CalendarLayout() {
	const { goToView } = useCalendarNavigation();
	return createElement(
		"div",
		null,
		createElement(
			"button",
			{
				type: "button",
				"aria-label": TO_WEEK,
				onClick: () => goToView("week"),
			},
			"Week",
		),
		createElement(AgendaView, {
			onPickSlot: () => undefined,
		}),
	);
}

const testRouter = (
	path: string,
	component: () => ReactNode = CalendarLayout,
): AnyRouter => {
	const rootRoute = createRootRoute({ component: Outlet });
	const viewRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/calendar/$view/$date",
		validateSearch: calendarSearchSchema,
		component,
	});
	// The agenda reads whether an event is open, which is a child of this route.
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

const mount = async () => {
	const dom = createDomHarness();
	harness = dom;
	seed(dom);
	const router = testRouter(`/calendar/agenda/${DATE}`);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.flush();
	return { dom, router };
};

describe("the day the address names", () => {
	it("asks for the weeks its 30 days fall in, one request each", async () => {
		const { dom } = await mount();
		const asked = eventWindows(dom);
		const expected = agendaWindows(DATE);
		assert.deepEqual(
			asked.map((window) => window.from).sort(),
			expected.map((window) => window.from).sort(),
		);
		for (const window of asked) {
			const days =
				(Date.parse(window.to) - Date.parse(window.from)) / 86_400_000;
			assert.equal(days, 7, "a read covered more than one week");
		}
	});
});

describe("dropping into the grid and back out", () => {
	it("keeps the day and the calendars the reader was looking at", async () => {
		const { dom, router } = await mount();
		await act(async () => {
			await router.navigate({
				to: "/calendar/$view/$date",
				params: { view: "agenda", date: DATE },
				search: { calendarId: [HOME, WORK] },
			});
		});
		await dom.flush();

		dom.click(dom.byLabel(TO_WEEK));
		await dom.flush();

		assert.equal(router.state.location.pathname, `/calendar/week/${DATE}`);
		assert.deepEqual(router.state.location.search.calendarId, [HOME, WORK]);
	});
});

/**
 * The layout's own read, bound exactly as the route binds it. Mounted without
 * the agenda, so any window in the cache came from here.
 */
function LayoutOnly() {
	const { view, date, calendarIds } = useCalendarAddress();
	useCalendarData({
		view,
		date,
		calendarIds,
		enabled: !calendarViewMountsAgenda(view),
	});
	return createElement("div", { "data-testid": "layout-only" });
}

describe("the layout's own week, at a zoom that does not draw it", () => {
	const mountLayout = async (view: string): Promise<DomHarness> => {
		const dom = createDomHarness();
		harness = dom;
		seed(dom);
		const router = testRouter(`/calendar/${view}/${DATE}`, LayoutOnly);
		await router.load();
		dom.renderApp(createElement(RouterProvider, { router }));
		await dom.flush();
		return dom;
	};

	it("reads the week the grid draws", async () => {
		const dom = await mountLayout("week");
		assert.deepEqual(
			eventWindows(dom).map((window) => window.from),
			[calendarWindow("week", DATE).from],
		);
	});

	it("asks for nothing at all at the agenda zoom", async () => {
		const dom = await mountLayout("agenda");
		assert.deepEqual(eventWindows(dom), []);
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
