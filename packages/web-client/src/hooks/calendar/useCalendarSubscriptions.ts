/**
 * Turning a subscribed calendar's refresh off and on (issue #1261).
 *
 * A 401 is not among the statuses owned here: a lapsed session escalates the
 * way it does everywhere else.
 */
import {
	calendarDetailOperationsUpdateCalendarMutation,
	calendarOperationsListCalendarsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useInvalidateCalendarReads } from "./useCalendarWrites";

export interface CalendarSubscriptionControls {
	setEnabled: (calendarId: string, enabled: boolean) => void;
	togglingCalendarId: string;
	/** The last pause or resume the server turned down, and whose it was. */
	toggleFailure: { calendarId: string; error: unknown };
}

export function useCalendarSubscriptions(): CalendarSubscriptionControls {
	const queryClient = useQueryClient();
	const invalidateReads = useInvalidateCalendarReads();
	const listKey = calendarOperationsListCalendarsQueryKey();
	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: listKey });
		invalidateReads();
	};

	const toggle = useMutation({
		...calendarDetailOperationsUpdateCalendarMutation(),
		onSuccess: invalidate,
	});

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
