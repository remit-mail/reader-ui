/**
 * Busy time over a window, merged across every calendar the account holds.
 *
 * Not the same question as "what is on the list". A calendar the reader has
 * unticked still takes their Thursday afternoon, so "am I free" is answered off
 * this and never off the rows on screen. The server does the merging, so two
 * overlapping meetings in two calendars are one span here, and an event marked
 * transparent or cancelled is not one at all.
 *
 * The endpoint takes no calendar filter, on purpose: narrowing it would answer
 * a question nobody asked. It carries the same refusals as the window read — a
 * window the server will not accept is stated in place, and a lapsed session
 * escalates rather than being drawn as a clear diary.
 */
import { calendarFreeBusyOperationsListCalendarFreeBusyOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapCalendarFreeBusyEvent,
	RemitImapCalendarFreeBusySpan,
} from "@remit/api-http-client/types.gen.ts";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
	calendarWindowError,
	calendarWindowOptions,
} from "./useCalendarEvents";
import type { CalendarWindow } from "./window";

export interface CalendarFreeBusyResult {
	spans: RemitImapCalendarFreeBusySpan[];
	/** What `spans` is merged from. An older server doesn't say. */
	events: RemitImapCalendarFreeBusyEvent[] | undefined;
	/** True until every window has answered, and while a failed one is asked again. */
	isLoading: boolean;
	error: unknown;
	refetch: () => void;
}

/**
 * Busy time a window at a time, for the same reason the events are read that
 * way: this endpoint refuses a window over a year too, so a range that grows
 * as the reader scrolls cannot be one request.
 */
export function useCalendarFreeBusyWeeks(
	windows: readonly CalendarWindow[],
	/** Asked again by itself: see `calendarWindowOptions`. */
	staysCurrent = false,
): CalendarFreeBusyResult {
	const queryClient = useQueryClient();
	return useQueries({
		queries: windows.map((window) => {
			const options = calendarFreeBusyOperationsListCalendarFreeBusyOptions({
				query: { from: window.from, to: window.to },
			});
			return {
				...options,
				...calendarWindowOptions(queryClient, options.queryKey, staysCurrent),
			};
		}),
		// The library keeps `spans` the same array until an answer changes it.
		combine: (results) => ({
			spans: results.flatMap((result) => result.data?.items ?? []),
			events: results.every((result) => result.data?.events)
				? results.flatMap((result) => result.data?.events ?? [])
				: undefined,
			isLoading: results.some(
				(result) =>
					result.isPending ||
					(result.isFetching && calendarWindowError(result, staysCurrent)),
			),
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
