import { calendarOperationsListCalendarsOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { calendarOperationsListCalendars } from "@remit/api-http-client/sdk.gen.ts";
import type {
	CalendarOperationsListCalendarsResponse,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { CalendarColorId, CalendarDescriptor } from "@remit/ui";
import {
	type QueryClient,
	queryOptions,
	useQuery,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { configOptions } from "../../lib/config-options";
import { toCalendarDescriptor } from "./instance";

/** The server keeps it up to date from somewhere else. */
export const comesFromElsewhere = ({
	source,
}: RemitImapCalendarResponse): boolean =>
	source === "Subscribed" || source === "Connected";

/** One that is off isn't read, so it has nothing new to wait for. */
export const isReadElsewhere = (calendar: RemitImapCalendarResponse): boolean =>
	comesFromElsewhere(calendar) && calendar.subscriptionEnabled;

/**
 * Asks again for what is drawn from these calendars. An event is asked for again
 * only when it is in one of them: an open editor of any other keeps the version
 * it was opened on.
 */
export const rereadEvents = async (
	client: QueryClient,
	calendarIds: readonly string[],
): Promise<void> => {
	const reads = [
		{ _id: "calendarEventOperationsListCalendarEvents" },
		{ _id: "calendarFreeBusyOperationsListCalendarFreeBusy" },
		...calendarIds.map((calendarId) => ({
			_id: "calendarEventDetailOperationsGetCalendarEvent",
			query: { calendarId },
		})),
	].map((read) => ({ queryKey: [read] }));
	// A first answer still on its way can be from before the change, and an
	// invalidation alone would settle for it.
	await Promise.all(reads.map((read) => client.cancelQueries(read)));
	await Promise.all(reads.map((read) => client.invalidateQueries(read)));
};

/**
 * The listing of the calendars. It is also what tells that a subscribed or
 * connected calendar has new events, or that a calendar was added elsewhere,
 * whichever screen asked, so it asks for those events itself.
 */
export const calendarListOptions = () => {
	const options = calendarOperationsListCalendarsOptions();
	return queryOptions({
		...options,
		queryFn: async ({ client, signal }) => {
			const { data } = await calendarOperationsListCalendars({
				signal,
				throwOnError: true,
			});
			const held =
				client.getQueryData<CalendarOperationsListCalendarsResponse>(
					options.queryKey,
				)?.items ?? data.items;
			const changed = data.items.filter((calendar) => {
				const before = held.find(
					({ calendarId }) => calendarId === calendar.calendarId,
				);
				if (!before) return true;
				return (
					comesFromElsewhere(calendar) &&
					before.syncSequence < calendar.syncSequence
				);
			});
			if (changed.length > 0)
				void rereadEvents(
					client,
					changed.map(({ calendarId }) => calendarId),
				);
			return data;
		},
	});
};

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
	const { data, isLoading, error, refetch } = useQuery(calendarListOptions());
	// The layouts load the accounts. This only reads them, and asks for nothing.
	const accounts = useQuery({ ...configOptions(), enabled: false }).data
		?.accounts;

	return useMemo(() => {
		const all = data?.items ?? [];
		const items = all.filter((item) => item.componentSet !== "VtodoOnly");
		const calendars = items.map((item) => toCalendarDescriptor(item, accounts));
		const taskLists = all
			.filter((item) => item.componentSet === "VtodoOnly")
			.map((item) => toCalendarDescriptor(item));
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
	}, [data, accounts, isLoading, error, refetch]);
}
