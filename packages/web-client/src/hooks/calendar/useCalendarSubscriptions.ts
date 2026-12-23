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
import type {
	RemitImapCalendarColor,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useInvalidateCalendarReads } from "./useCalendarWrites";

export interface CalendarSubscribeRequest {
	displayName: string;
	url: string;
}

export interface CalendarSubscriptionControls {
	/** `onDone` gets the new calendar's id once the list of calendars holds it. */
	subscribe: (
		request: CalendarSubscribeRequest,
		onDone: (calendarId: string) => void,
	) => void;
	isSubscribing: boolean;
	subscribeError: unknown;
	setEnabled: (calendarId: string, enabled: boolean) => void;
	togglingCalendarId: string;
	/** The last pause or resume the server turned down, and whose it was. */
	toggleFailure: { calendarId: string; error: unknown };
}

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
	const invalidate = () => {
		invalidateReads();
		return queryClient.invalidateQueries({
			queryKey: calendarOperationsListCalendarsQueryKey(),
		});
	};

	const create = useMutation({
		...calendarOperationsCreateCalendarMutation(),
		onSuccess: invalidate,
	});

	const toggle = useMutation({
		...calendarDetailOperationsUpdateCalendarMutation(),
		onSuccess: invalidate,
	});

	const { mutate: createCalendar } = create;
	const subscribe = useCallback(
		(
			request: CalendarSubscribeRequest,
			onDone: (calendarId: string) => void,
		) => {
			const listed = queryClient.getQueryData<{
				items: RemitImapCalendarResponse[];
			}>(calendarOperationsListCalendarsQueryKey());
			createCalendar(
				{
					body: {
						urlSegment: `subscribed-${Date.now().toString(36)}`,
						displayName: request.displayName.trim(),
						subscriptionUrl: request.url.trim(),
						color: nextColor(listed?.items ?? []),
					},
				},
				{ onSuccess: ({ calendarId }) => onDone(calendarId) },
			);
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
		isSubscribing: create.isPending,
		subscribeError: create.error,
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
