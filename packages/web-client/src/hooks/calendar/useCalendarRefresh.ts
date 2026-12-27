/**
 * Asks the server to read the subscribed and connected calendars again when
 * somebody looks at events. It answers before it has read anything, so the listing
 * is asked until every one of them was read for this request. A read that was cut
 * off never reports that it is done, so the wait has an end.
 *
 * An account that just signed in has no calendars yet: the same read brings them.
 *
 * The calendar's own screen also asks for the listing at every look, because a
 * calendar can have been added on another device.
 */
import { calendarOperationsRefreshCalendars } from "@remit/api-http-client/sdk.gen.ts";
import { focusManager, useQuery } from "@tanstack/react-query";
import { configOptions } from "../../lib/config-options";
import { bringsCalendars } from "../../lib/sign-in";
import {
	calendarListOptions,
	isReadElsewhere,
	useCalendars,
} from "./useCalendars";

export const CALENDAR_REFRESH_INTERVAL = 60_000;
export const CALENDAR_READ_POLL_INTERVAL = 2_000;
export const CALENDAR_READ_WAIT = 10_000;

interface CalendarRefreshRequest {
	/**
	 * The calendar's own screen asks at every look, and again while it is visible.
	 * Another surface asks at a look, unless that was just done.
	 */
	staysCurrent: boolean;
	/** False while there are no events to look at. */
	enabled?: boolean;
}

export function useCalendarRefresh({
	staysCurrent,
	enabled = true,
}: CalendarRefreshRequest): void {
	const { collections, isListed } = useCalendars();
	const { data: config } = useQuery(configOptions());
	const readElsewhere = collections.filter(isReadElsewhere);
	const awaitsCalendars =
		isListed &&
		(config?.accounts ?? []).some(
			(account) =>
				bringsCalendars(account) &&
				!collections.some(({ accountId }) => accountId === account.accountId),
		);
	const hasReads = enabled && (awaitsCalendars || readElsewhere.length > 0);
	const { data: requestedAt, dataUpdatedAt: answeredAt } = useQuery({
		queryKey: ["refresh-calendars"],
		queryFn: async () => {
			const { data } = await calendarOperationsRefreshCalendars({
				throwOnError: true,
			});
			return data.requestedAt;
		},
		// Opened in a tab nobody looks at yet, it waits for the first look.
		enabled: () => hasReads && focusManager.isFocused(),
		staleTime: staysCurrent ? 0 : CALENDAR_REFRESH_INTERVAL,
		refetchInterval: staysCurrent && CALENDAR_REFRESH_INTERVAL,
		refetchOnWindowFocus: true,
	});
	const isReading =
		hasReads &&
		requestedAt !== undefined &&
		(awaitsCalendars ||
			readElsewhere.some(
				({ subscriptionCheckedAt }) => subscriptionCheckedAt < requestedAt,
			));
	useQuery({
		...calendarListOptions(),
		refetchOnWindowFocus: staysCurrent && "always",
		refetchInterval: () =>
			isReading &&
			Date.now() - answeredAt < CALENDAR_READ_WAIT &&
			CALENDAR_READ_POLL_INTERVAL,
	});
}
