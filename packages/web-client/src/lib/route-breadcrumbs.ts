/**
 * A constant-size ring of the last few in-app navigations, captured from the
 * router's `onResolved` event (see router.tsx). It gives a bug report a
 * navigation trail, so "Steps to reproduce" has something concrete even when
 * the reporter leaves the template blank.
 *
 * PRIVACY — like request breadcrumbs, this is METADATA ONLY and the tracker is
 * public. A route entry is the id of the route the router matched, such as
 * `/mail/$mailboxId/$threadId/`, and a timestamp. The concrete path stays here.
 */

export interface RouteBreadcrumb {
	/** The matched route's id, or undefined where no route matched. */
	route: string | undefined;
	timestamp: string;
}

const MAX_ENTRIES = 8;

const ring: RouteBreadcrumb[] = [];
let lastPathname: string | undefined;

/**
 * Record a navigation. The pathname only tells one place from the next, so that
 * opening a second thread is a step and a changed query is not.
 */
export function recordRoute(pathname: string, route: string | undefined): void {
	if (pathname === lastPathname) return;
	lastPathname = pathname;
	ring.push({ route, timestamp: new Date().toISOString() });
	if (ring.length > MAX_ENTRIES) ring.shift();
}

/** The captured navigations, oldest first. A copy — callers cannot mutate the ring. */
export function getRecentRoutes(): readonly RouteBreadcrumb[] {
	return ring.slice();
}

/** Test-only: clear the ring. */
export function __resetRouteBreadcrumbs(): void {
	ring.length = 0;
	lastPathname = undefined;
}
