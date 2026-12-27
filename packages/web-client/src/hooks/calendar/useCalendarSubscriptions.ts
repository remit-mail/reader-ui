/**
 * Subscribing a new calendar to a read-only iCalendar URL, and turning an
 * existing subscription's refresh off and on (issue #1261).
 *
 * The server fetches the feed before it creates anything, so a refused
 * subscribe leaves no calendar behind and its reason is what the form states.
 * A 401 is not among the statuses owned here: a lapsed session escalates the
 * way it does everywhere else.
 */
import {
	calendarDetailOperationsUpdateCalendarMutation,
	calendarOperationsCreateCalendarMutation,
	calendarOperationsListCalendarsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { Options } from "@remit/api-http-client/sdk.gen.ts";
import type {
	CalendarOperationsCreateCalendarData,
	CalendarOperationsListCalendarsResponse,
	RemitImapCalendarColor,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
	clearTypedCalendar,
	type TypedCalendar,
} from "../../lib/typed-calendar";
import { useInvalidateCalendarReads } from "./useCalendarWrites";

/** How a calendar being added is found again once the form has gone. */
export const ADD_CALENDAR_KEY = ["add-calendar"];

export type CreateCalendarVariables =
	Options<CalendarOperationsCreateCalendarData>;

export interface CalendarSubscriptionControls {
	/**
	 * Needs the list of calendars to have loaded. Once this is done, the list holds
	 * the new one. `useAddCalendarAttempt` tells how it goes.
	 */
	subscribe: (request: TypedCalendar) => void;
	/** Lets go of the request, which holds the calendar's secret address. */
	forgetSubscribe: () => void;
	setEnabled: (calendarId: string, enabled: boolean) => void;
	togglingCalendarId: string;
	/** The last pause or resume the server turned down, and whose it was. */
	toggleFailure: { calendarId: string; error: unknown };
}

const urlSegmentFor = (): string =>
	`subscribed-${crypto.randomUUID().slice(0, 8)}`;

const COLORS: readonly RemitImapCalendarColor[] = [
	"Cal1",
	"Cal2",
	"Cal3",
	"Cal4",
	"Cal5",
	"Cal6",
];

/** A colour no calendar has yet, so the new events stand out from the old ones. */
const nextColor = (
	calendars: readonly RemitImapCalendarResponse[],
): RemitImapCalendarColor =>
	COLORS.find((color) => calendars.every((held) => held.color !== color)) ??
	COLORS[calendars.length % COLORS.length];

export function useCalendarSubscriptions(): CalendarSubscriptionControls {
	const queryClient = useQueryClient();
	const invalidateReads = useInvalidateCalendarReads();
	const listKey = calendarOperationsListCalendarsQueryKey();
	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: listKey });
		invalidateReads();
	};

	const create = useMutation({
		...calendarOperationsCreateCalendarMutation(),
		mutationKey: ADD_CALENDAR_KEY,
		gcTime: Number.POSITIVE_INFINITY,
		onSuccess: async (created) => {
			// A listing asked for before the create would answer without it.
			await queryClient.cancelQueries({ queryKey: listKey });
			// The answer to the create is enough to show it. Were it to wait for the
			// listing, one that fails or hangs would hide a calendar that exists.
			// A listing answered in between can hold it already.
			queryClient.setQueryData<CalendarOperationsListCalendarsResponse>(
				listKey,
				(listed) =>
					!listed ||
					listed.items.some((item) => item.calendarId === created.calendarId)
						? listed
						: { ...listed, items: [...listed.items, created] },
			);
			invalidate();
			clearTypedCalendar();
		},
	});

	const toggle = useMutation({
		...calendarDetailOperationsUpdateCalendarMutation(),
		onSuccess: invalidate,
	});

	const { mutate: createCalendar, reset: forgetSubscribe } = create;
	const subscribe = useCallback(
		(request: TypedCalendar) => {
			const listed =
				queryClient.getQueryData<CalendarOperationsListCalendarsResponse>(
					calendarOperationsListCalendarsQueryKey(),
				);
			createCalendar({
				body: {
					urlSegment: urlSegmentFor(),
					displayName: request.displayName.trim(),
					subscriptionUrl: request.url.trim(),
					color: nextColor(listed?.items ?? []),
				},
			});
		},
		[createCalendar, queryClient],
	);

	const { mutate: updateCalendar } = toggle;
	const setEnabled = useCallback(
		(calendarId: string, enabled: boolean) => {
			updateCalendar({
				path: { calendarId },
				body: { subscriptionEnabled: enabled },
			});
		},
		[updateCalendar],
	);

	return {
		subscribe,
		forgetSubscribe,
		setEnabled,
		togglingCalendarId: toggle.isPending
			? (toggle.variables?.path.calendarId ?? "")
			: "",
		toggleFailure: {
			calendarId: toggle.variables?.path.calendarId ?? "",
			error: toggle.error,
		},
	};
}
