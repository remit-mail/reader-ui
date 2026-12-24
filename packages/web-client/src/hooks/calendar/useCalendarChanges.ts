/**
 * The changes to events in connected calendars that aren't at the provider yet,
 * and the answer to one that waits for the person.
 */
import {
	calendarChangeOperationsListOpenCalendarChangesOptions,
	calendarEventChangeOperationsResolveCalendarChangeMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapCalendarChangeChoice,
	RemitImapOpenCalendarChange,
} from "@remit/api-http-client/types.gen.ts";
import { formatErrorMessage } from "@remit/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import { codedApiErrorBody } from "../../lib/api";
import { useCalendars } from "./useCalendars";
import { useInvalidateCalendarReads } from "./useCalendarWrites";

export interface OpenCalendarChangesResult {
	changes: RemitImapOpenCalendarChange[];
	/** Why the changes could not be read; null when they were. */
	error: unknown;
	retry: () => void;
}

/** Asks for nothing for somebody without a connected calendar that is on. */
export function useOpenCalendarChanges(): OpenCalendarChangesResult {
	const { collections } = useCalendars();
	const { data, error, refetch } = useQuery({
		...calendarChangeOperationsListOpenCalendarChangesOptions(),
		enabled: collections.some(
			({ source, subscriptionEnabled }) =>
				source === "Connected" && subscriptionEnabled,
		),
	});
	return {
		changes: data?.items ?? [],
		error,
		retry: () => {
			void refetch();
		},
	};
}

export type CalendarChangeOutcome =
	/** `eventLeft` is false when the choice took the event off the calendar. */
	| { kind: "resolved"; eventLeft: boolean }
	/** The event has a later change by now, which the person hasn't seen yet. */
	| { kind: "replaced" }
	| { kind: "refused"; message: string };

export interface CalendarChangeAnswer {
	calendarObjectId: string;
	changeId: string;
	keep: RemitImapCalendarChangeChoice;
}

export function useResolveCalendarChange(): {
	resolve: (answer: CalendarChangeAnswer) => Promise<CalendarChangeOutcome>;
	isResolving: boolean;
} {
	const { mutateAsync, isPending } = useMutation({
		...calendarEventChangeOperationsResolveCalendarChangeMutation(),
		// A refused answer means that what is on screen is out of date as well.
		onSettled: useInvalidateCalendarReads(),
	});
	return {
		resolve: ({ calendarObjectId, changeId, keep }) =>
			mutateAsync({ path: { calendarObjectId }, body: { changeId, keep } })
				.then(
					(event): CalendarChangeOutcome => ({
						kind: "resolved",
						eventLeft: Boolean(event && "calendarObjectId" in event),
					}),
				)
				.catch(
					(error: unknown): CalendarChangeOutcome =>
						codedApiErrorBody(error)?.code === "change_replaced"
							? { kind: "replaced" }
							: { kind: "refused", message: formatErrorMessage(error) },
				),
		isResolving: isPending,
	};
}
