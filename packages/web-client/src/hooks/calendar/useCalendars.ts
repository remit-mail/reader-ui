import { calendarOperationsListCalendarsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapCalendarResponse } from "@remit/api-http-client/types.gen.ts";
import type { CalendarColorId, CalendarDescriptor } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { toCalendarDescriptor } from "./instance";

export interface CalendarsResult {
	calendars: CalendarDescriptor[];
	/** The task lists: collections that hold tasks and no events, left out of `calendars`. */
	taskLists: CalendarDescriptor[];
	/** The collections as the API returned them, for a surface that manages them. */
	collections: RemitImapCalendarResponse[];
	colorByCalendarId: Record<string, CalendarColorId>;
	/** The zone each collection's floating times are read in. */
	timeZoneByCalendarId: Record<string, string>;
	/**
	 * Where an accepted invitation lands: the collection the account was
	 * provisioned with, or the first one when that is gone. `""` until the
	 * listing has answered.
	 */
	defaultCalendarId: string;
	isLoading: boolean;
	/** The listing has answered, also when that was with no calendars at all. */
	isListed: boolean;
	/** Why the listing could not be read; null when it was. */
	error: unknown;
	retry: () => void;
}

export function useCalendars(): CalendarsResult {
	const { data, isLoading, error, refetch } = useQuery(
		calendarOperationsListCalendarsOptions(),
	);

	return useMemo(() => {
		const all = data?.items ?? [];
		const items = all.filter((item) => item.componentSet !== "VtodoOnly");
		const calendars = items.map(toCalendarDescriptor);
		const taskLists = all
			.filter((item) => item.componentSet === "VtodoOnly")
			.map(toCalendarDescriptor);
		return {
			calendars,
			taskLists,
			collections: all,
			colorByCalendarId: Object.fromEntries(
				calendars.map((calendar) => [calendar.id, calendar.color]),
			),
			timeZoneByCalendarId: Object.fromEntries(
				all.map((item) => [item.calendarId, item.timezone]),
			),
			defaultCalendarId:
				(items.find((item) => item.source === "Default") ?? items[0])
					?.calendarId ?? "",
			isLoading,
			isListed: data !== undefined,
			error: error ?? null,
			retry: () => {
				void refetch();
			},
		};
	}, [data, isLoading, error, refetch]);
}
