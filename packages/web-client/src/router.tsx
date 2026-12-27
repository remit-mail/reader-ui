import type { QueryClient } from "@tanstack/react-query";
import {
	createBrowserHistory,
	createRouter,
	type RouterHistory,
} from "@tanstack/react-router";
import { ListRowsSkeleton } from "./components/layout/AppShellSkeleton";
import { setRouteSource } from "./lib/client-error-beacon";
import { takeCodeFromAddress } from "./lib/open-router";
import { recordRoute } from "./lib/route-breadcrumbs";
import { stringifySearch } from "./lib/search-params";
import type { Telemetry } from "./lib/telemetry";
import { routeTree } from "./routeTree.gen";

export interface RouterContext {
	queryClient: QueryClient;
}

export const createAppRouter = (
	queryClient: QueryClient,
	telemetry: Telemetry,
	history: RouterHistory = createBrowserHistory(),
) => {
	takeCodeFromAddress(history);
	const router = createRouter({
		routeTree,
		context: { queryClient },
		history,
		// A query param that carries a list writes one param per value
		// (`lib/search-params.ts`), which is what the router's own reader already
		// expects and what a hand-written link says.
		stringifySearch,
		defaultPreload: "intent",
		// A route arrives with its own code, and each mail list carries a whole pane
		// in it. Without a pending state the router keeps the previous route on
		// screen for that fetch and first mount, under the new address — so the list
		// the reader has left stays interactive: a click routes through its handlers
		// and takes them back to it, and the keyboard drives its cursor. Preloading
		// on intent does not close that: it fires on hover and focus, so it only
		// moves the window's start, and it never applies to the navigations the
		// keyboard shortcuts make.
		//
		// 200ms is above a preloaded transition, which lands in tens of milliseconds
		// and so paints no skeleton at all, and below the point where a stale list
		// invites a click. Once shown it stays 300ms, so a transition that settles
		// just after the threshold does not strobe.
		//
		// The sidebar stays up around a list that is arriving, so only `/mail` and
		// `/calendar` themselves stand in for the whole shell.
		defaultPendingComponent: ListRowsSkeleton,
		defaultPendingMs: 200,
		defaultPendingMinMs: 300,
	});

	const routeOf = (pathname: string) =>
		router.getMatchedRoutes(pathname)[2]?.id;

	// The error beacon and a bug report name the route by its id, never by the
	// concrete path, and match the current location even before the provider mounts.
	setRouteSource(() => routeOf(router.latestLocation.pathname));

	router.subscribe("onResolved", (event) => {
		telemetry.recordPageView(event.toLocation.pathname);
		// A navigation trail for bug reports: route ids, never the concrete path.
		const { pathname } = event.toLocation;
		recordRoute(pathname, routeOf(pathname));
	});

	return router;
};

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof createAppRouter>;
	}
}
