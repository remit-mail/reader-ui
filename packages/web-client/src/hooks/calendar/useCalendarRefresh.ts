/**
 * Reads the subscribed calendars again at their source while somebody looks at
 * the calendar: when it opens, when they come back to it, and as long as it is
 * visible. The server starts no read of its own.
 *
 * It answers before it has read anything, so the listing is asked until every
 * subscription was read for this request. `calendarListOptions` then brings in
 * the events of the ones that changed. A read can be cut off, and then no answer
 * ever says that it is done, so the wait has an end. The next request makes up
 * for that, and for one that fails, which says nothing because nobody asked.
 */
import { calendarOperationsRefreshCalendars } from "@remit/api-http-client/sdk.gen.ts";
import { focusManager, useQuery } from "@tanstack/react-query";
import { calendarListOptions, useCalendars } from "./useCalendars";

/** Each request downloads and compares every subscribed calendar whole. */
export const CALENDAR_REFRESH_INTERVAL = 60_000;
export const CALENDAR_READ_POLL_INTERVAL = 2_000;
export const CALENDAR_READ_WAIT = 10_000;

export function useCalendarRefresh(): void {
	const subscriptions = useCalendars().collections.filter(
		({ source, subscriptionEnabled }) =>
			source === "Subscribed" && subscriptionEnabled,
	);
	const { data: requestedAt, dataUpdatedAt: answeredAt } = useQuery({
		queryKey: ["refresh-calendars"],
		queryFn: async () => {
			const { data } = await calendarOperationsRefreshCalendars({
				throwOnError: true,
			});
			return data.requestedAt;
		},
		// Opened in a tab nobody looks at yet, it waits for the first look.
		enabled: () => subscriptions.length > 0 && focusManager.isFocused(),
		staleTime: 0,
		refetchInterval: CALENDAR_REFRESH_INTERVAL,
		refetchOnWindowFocus: true,
	});
	const isReading =
		requestedAt !== undefined &&
		subscriptions.some(
			({ subscriptionCheckedAt }) => subscriptionCheckedAt < requestedAt,
		);
	useQuery({
		...calendarListOptions(),
		refetchInterval: () =>
			isReading &&
			Date.now() - answeredAt < CALENDAR_READ_WAIT &&
			CALENDAR_READ_POLL_INTERVAL,
	});
}
