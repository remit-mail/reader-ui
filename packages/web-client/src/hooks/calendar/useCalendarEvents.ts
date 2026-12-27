/**
 * Expanded occurrences over a window.
 *
 * The server does the expansion, so nothing here reads an RRULE: a week grid
 * and the agenda draw the same instances because they asked the same question,
 * not because they each ran the same maths.
 *
 * The query is keyed by the window rather than by the day the address names, so
 * every day inside a week shares one cache entry and stepping back to a week
 * already read draws from it. The window either side is prefetched, which is
 * what makes prev and next land on a full calendar instead of a spinner.
 */
import { calendarEventOperationsListCalendarEventsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { Options } from "@remit/api-http-client/sdk.gen.ts";
import type {
	CalendarEventOperationsListCalendarEventsData,
	RemitImapCalendarEventInstance,
} from "@remit/api-http-client/types.gen.ts";
import type { CalendarViewId } from "@remit/ui";
import {
	type QueryClient,
	type QueryKey,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { stepCalendarDate } from "../../lib/calendar-route";
import { retryRefresh } from "../../lib/retry-refresh";
import { CALENDAR_REFRESH_INTERVAL } from "./useCalendarRefresh";
import { type CalendarWindow, calendarWindow } from "./window";

/**
 * How long a window stays worth reusing.
 *
 * Explicit rather than inherited, because prefetching is the whole point: a
 * warmed week that is already stale by the time the reader steps onto it is
 * fetched twice and the step waits anyway. A write here invalidates the windows
 * it touched, and a subscribed calendar that changed all of them, so this is
 * about changes made on another device.
 */
export const CALENDAR_WINDOW_STALE_TIME = 5 * 60_000;

/**
 * How a window is kept. One that `staysCurrent`, which is the calendar's own
 * screen, asks again by itself while it is visible, and on being looked at again.
 * After an answer that failed it tries a few times more and then asks sooner,
 * because what it draws is known to be old, or to miss a calendar just added.
 */
export const calendarWindowOptions = (
	queryClient: QueryClient,
	queryKey: QueryKey,
	staysCurrent: boolean,
) => ({
	staleTime: CALENDAR_WINDOW_STALE_TIME,
	...(staysCurrent && {
		retry: retryRefresh(queryClient, queryKey),
		refetchInterval: ({ state }: { state: { isInvalidated: boolean } }) =>
			state.isInvalidated
				? CALENDAR_REFRESH_INTERVAL
				: CALENDAR_WINDOW_STALE_TIME,
		refetchOnWindowFocus: true,
	}),
});

/**
 * The error a window has to show. The calendar's own screen keeps drawing what it
 * read when asking again fails, and the next time it asks makes up for it. Every
 * other surface answers a question with it, and an old answer is not one.
 */
export const calendarWindowError = (
	{ error, isLoadingError }: { error: unknown; isLoadingError: boolean },
	staysCurrent: boolean,
): unknown => (staysCurrent && !isLoadingError ? null : error);

export interface CalendarEventWindowRequest extends CalendarWindow {
	/** Empty asks about every calendar the account holds. */
	calendarIds: readonly string[];
	/** False while the tick list is still being resolved against real calendars. */
	enabled?: boolean;
	/** Asked again by itself: see `calendarWindowOptions`. */
	staysCurrent?: boolean;
}

export interface CalendarEventWindowResult {
	instances: RemitImapCalendarEventInstance[];
	isLoading: boolean;
	/** A refusal this surface renders inline. Null when the read succeeded. */
	error: unknown;
	refetch: () => void;
}

const requestOptions = ({
	from,
	to,
	calendarIds,
}: CalendarEventWindowRequest): Options<CalendarEventOperationsListCalendarEventsData> => ({
	query:
		calendarIds.length === 0
			? { from, to }
			: { from, to, calendarId: [...calendarIds] },
});

/** One window, asked for once however many surfaces are drawing it. */
export function useCalendarEventWindow(
	request: CalendarEventWindowRequest,
): CalendarEventWindowResult {
	const staysCurrent = request.staysCurrent ?? false;
	const queryClient = useQueryClient();
	const options = calendarEventOperationsListCalendarEventsOptions(
		requestOptions(request),
	);
	const { data, isLoading, isLoadingError, error, refetch } = useQuery({
		...options,
		...calendarWindowOptions(queryClient, options.queryKey, staysCurrent),
		enabled: request.enabled ?? true,
	});

	return {
		instances: data?.items ?? [],
		isLoading,
		error: calendarWindowError({ error, isLoadingError }, staysCurrent),
		refetch: () => {
			refetch();
		},
	};
}

/**
 * Several windows at once, each fetched and cached on its own.
 *
 * This is what lets a surface hold a range wider than a single read may ask
 * for: the server refuses a window over a year, and one request that grows
 * every time the reader reaches an end eventually becomes that window and
 * replaces what is on screen with a refusal. A week per request has no such
 * ceiling — reaching an end adds a key rather than widening one — and because
 * the keys are the grid's own, dropping into the week grid and coming back out
 * draws from what the agenda already fetched, and vice versa.
 *
 * Windows already held keep their entries while a new one is in flight, so
 * nothing on screen is given up to fetch what is beside it.
 */
export function useCalendarEventWeeks(
	windows: readonly CalendarWindow[],
	calendarIds: readonly string[],
	enabled: boolean,
	staysCurrent: boolean,
): CalendarEventWindowResult {
	const queryClient = useQueryClient();
	return useQueries({
		queries: windows.map((window) => {
			const options = calendarEventOperationsListCalendarEventsOptions(
				requestOptions({ ...window, calendarIds }),
			);
			return {
				...options,
				...calendarWindowOptions(queryClient, options.queryKey, staysCurrent),
				enabled,
			};
		}),
		// The library keeps `instances` the same array until an answer changes it.
		combine: (results) => ({
			instances: results.flatMap((result) => result.data?.items ?? []),
			isLoading: results.some((result) => result.isPending),
			error:
				results
					.map((result) => calendarWindowError(result, staysCurrent))
					.find(Boolean) ?? null,
			refetch: () => {
				for (const result of results) {
					if (result.error) result.refetch();
				}
			},
		}),
	});
}

/**
 * The windows either side of the one on screen, warmed while the reader is
 * looking at this one. A step is a navigation, and a navigation that has to
 * wait for a request reads as the calendar being slow rather than as the week
 * being fetched.
 */
export function usePrefetchAdjacentWindows(
	view: CalendarViewId,
	date: string,
	calendarIds: readonly string[],
	enabled: boolean,
): void {
	const queryClient = useQueryClient();
	const key = [...calendarIds].join(",");

	useEffect(() => {
		if (!enabled) return;
		const ids = key === "" ? [] : key.split(",");
		for (const direction of [-1, 1] as const) {
			const neighbour = calendarWindow(
				view,
				stepCalendarDate(date, view, direction),
			);
			void queryClient.prefetchQuery({
				...calendarEventOperationsListCalendarEventsOptions(
					requestOptions({ ...neighbour, calendarIds: ids }),
				),
				staleTime: CALENDAR_WINDOW_STALE_TIME,
			});
		}
	}, [queryClient, view, date, key, enabled]);
}
