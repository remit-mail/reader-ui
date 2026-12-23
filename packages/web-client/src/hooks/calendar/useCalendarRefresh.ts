/**
 * Reads the subscribed calendars again at their source while somebody looks at
 * the calendar: when it opens, when they come back to it, and as long as it is
 * visible. The server starts no read of its own.
 *
 * It answers before it has read anything, so the listing is asked until every
 * subscription was read for this request. `calendarListOptions` then brings in
 * the events of the ones that changed. A request that fails says nothing,
 * because nobody asked for it, and the next one makes up for it.
 */
import { calendarOperationsRefreshCalendars } from "@remit/api-http-client/sdk.gen.ts";
import { focusManager, useQuery } from "@tanstack/react-query";
import { calendarListOptions, useCalendars } from "./useCalendars";

/** As often as an open mailbox asks for its mail. */
export const CALENDAR_REFRESH_INTERVAL = 30_000;
export const CALENDAR_READ_POLL_INTERVAL = 2_000;

export function useCalendarRefresh(): void {
	const subscriptions = useCalendars().collections.filter(
		({ source, subscriptionEnabled }) =>
			source === "Subscribed" && subscriptionEnabled,
	);
	const { data: requestedAt } = useQuery({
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
		refetchInterval: isReading && CALENDAR_READ_POLL_INTERVAL,
	});
}
