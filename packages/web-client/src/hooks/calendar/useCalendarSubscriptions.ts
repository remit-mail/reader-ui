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
import {
	type UseMutationOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { useInvalidateCalendarReads } from "./useCalendarWrites";

export interface CalendarSubscribeRequest {
	displayName: string;
	url: string;
}

export type CreateCalendarVariables =
	Options<CalendarOperationsCreateCalendarData>;

export interface CalendarSubscriptionControls {
	/**
	 * Needs the list of calendars to have loaded. `onDone` gets the new calendar's
	 * id, and the list holds it by then.
	 */
	subscribe: (
		request: CalendarSubscribeRequest,
		onDone: (calendarId: string) => void,
	) => void;
	isSubscribing: boolean;
	subscribeError: unknown;
	/** Lets go of a refused request, which holds the calendar's secret address. */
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

/**
 * `kept` is how the subscribe is found again once this has unmounted. Without
 * it a request leaves the memory a second after this lets go of it, because its
 * address is a password.
 */
export function useCalendarSubscriptions(
	kept?: Pick<UseMutationOptions, "mutationKey" | "gcTime">,
): CalendarSubscriptionControls {
	const queryClient = useQueryClient();
	const invalidateReads = useInvalidateCalendarReads();
	const listKey = calendarOperationsListCalendarsQueryKey();
	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: listKey });
		invalidateReads();
	};

	const create = useMutation({
		...calendarOperationsCreateCalendarMutation(),
		// Zero would check again nonstop for as long as an address is being read.
		gcTime: 1_000,
		...kept,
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
		},
	});

	const toggle = useMutation({
		...calendarDetailOperationsUpdateCalendarMutation(),
		onSuccess: invalidate,
	});

	const { mutate: createCalendar, reset: forgetSubscribe } = create;
	const subscribe = useCallback(
		(
			request: CalendarSubscribeRequest,
			onDone: (calendarId: string) => void,
		) => {
			const listed =
				queryClient.getQueryData<CalendarOperationsListCalendarsResponse>(
					calendarOperationsListCalendarsQueryKey(),
				);
			createCalendar(
				{
					body: {
						urlSegment: urlSegmentFor(),
						displayName: request.displayName.trim(),
						subscriptionUrl: request.url.trim(),
						color: nextColor(listed?.items ?? []),
					},
				},
				{
					onSuccess: ({ calendarId }) => {
						forgetSubscribe();
						onDone(calendarId);
					},
				},
			);
		},
		[createCalendar, forgetSubscribe, queryClient],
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
