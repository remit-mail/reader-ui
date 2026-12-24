/**
 * Asks the server to read the subscribed calendars again when somebody looks at
 * events. It answers before it has read anything, so the listing is asked until
 * every subscription was read for this request. A read that was cut off never
 * reports that it is done, so the wait has an end.
 */
import { calendarOperationsRefreshCalendars } from "@remit/api-http-client/sdk.gen.ts";
import { focusManager, useQuery } from "@tanstack/react-query";
import { calendarListOptions, useCalendars } from "./useCalendars";

export const CALENDAR_REFRESH_INTERVAL = 60_000;
export const CALENDAR_READ_POLL_INTERVAL = 2_000;
export const CALENDAR_READ_WAIT = 10_000;

interface CalendarRefreshRequest {
	/**
	 * The calendar's own screen asks at every look, and again while it is visible.
	 * Another surface asks at a look unless that was just done, and again only
	 * when the last request did not bring an answer.
	 */
	staysCurrent: boolean;
	/** False while there are no events to look at. */
	enabled?: boolean;
}

export function useCalendarRefresh({
	staysCurrent,
	enabled = true,
}: CalendarRefreshRequest): void {
	const { collections } = useCalendars();
	const subscriptions = enabled
		? collections.filter(
				({ source, subscriptionEnabled }) =>
					source === "Subscribed" && subscriptionEnabled,
			)
		: [];
	const isUnread = (requestedAt: number | undefined) =>
		requestedAt !== undefined &&
		subscriptions.some(
			({ subscriptionCheckedAt }) => subscriptionCheckedAt < requestedAt,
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
		staleTime: staysCurrent ? 0 : CALENDAR_REFRESH_INTERVAL,
		refetchInterval: ({ state }) =>
			(staysCurrent || state.status === "error" || isUnread(state.data)) &&
			CALENDAR_REFRESH_INTERVAL,
		refetchOnWindowFocus: true,
	});
	const isReading = isUnread(requestedAt);
	useQuery({
		...calendarListOptions(),
		refetchInterval: () =>
			isReading &&
			Date.now() - answeredAt < CALENDAR_READ_WAIT &&
			CALENDAR_READ_POLL_INTERVAL,
	});
}
