/**
 * The calendar being added by its iCalendar address, from the calendar screen or
 * from Settings (issue #1261). The server reads the address before it creates
 * anything, so a refusal leaves no calendar behind.
 *
 * Reading the address can take half a minute, so the attempt is kept with the
 * app's other writes and not in the form: whoever closes the form, or leaves the
 * page, still finds out how it ended when they are back. It is held in memory
 * only, and only the current attempt is, because it holds the secret address.
 */
import { calendarOperationsListCalendarsQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	calendarOperationsCreateCalendar,
	type Options,
} from "@remit/api-http-client/sdk.gen.ts";
import type {
	CalendarOperationsCreateCalendarData,
	CalendarOperationsListCalendarsResponse,
	RemitImapCalendarColor,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type MutationState,
	useMutation,
	useMutationState,
	useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";
import { holdUpdates } from "../../lib/pwa-update";
import {
	clearTypedCalendar,
	type TypedCalendar,
} from "../../lib/typed-calendar";
import { useInvalidateCalendarReads } from "./useCalendarWrites";

/** Nobody has read a refusal before it was on the screen this long. */
export const REFUSAL_READ_AFTER = 1_000;

export type CreateCalendarVariables =
	Options<CalendarOperationsCreateCalendarData>;

const ours = { mutationKey: ["add-calendar"] };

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

/** `isFormShown`: the form is on the screen, and a refusal with it. */
export function useAddCalendarAttempt(isFormShown: boolean) {
	const queryClient = useQueryClient();
	const invalidateReads = useInvalidateCalendarReads();
	const listKey = calendarOperationsListCalendarsQueryKey();
	const { mutate, reset } = useMutation({
		...ours,
		gcTime: Number.POSITIVE_INFINITY,
		mutationFn: (variables: CreateCalendarVariables) =>
			holdUpdates(async () => {
				const { data } = await calendarOperationsCreateCalendar({
					...variables,
					throwOnError: true,
				});
				return data;
			}),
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
			void queryClient.invalidateQueries({ queryKey: listKey });
			invalidateReads();
			clearTypedCalendar();
		},
	});

	const mutations = queryClient.getMutationCache();
	const attempt = useMutationState({
		filters: ours,
		select: ({ state }) =>
			state as MutationState<
				RemitImapCalendarResponse,
				unknown,
				CreateCalendarVariables
			>,
	}).at(-1);
	const forget = () => {
		if (mutations.find({ ...ours, status: "pending" })) return;
		reset();
		for (const mutation of mutations.findAll(ours)) mutations.remove(mutation);
	};

	const showsRefusal = isFormShown && attempt?.status === "error";
	const shownAt = useRef<number>(undefined);
	const isUnread = () =>
		mutations.find({ ...ours, status: "error" }) !== undefined &&
		(shownAt.current === undefined ||
			Date.now() - shownAt.current < REFUSAL_READ_AFTER);
	const leave = useEffectEvent(() => {
		if (!isUnread()) forget();
		shownAt.current = undefined;
	});
	useEffect(() => {
		if (!showsRefusal) return;
		shownAt.current = Date.now();
		return () => leave();
	}, [showsRefusal]);

	return {
		/** Needs the list of calendars to have loaded. Once done, it holds the new one. */
		subscribe: ({ displayName, url }: TypedCalendar) => {
			forget();
			const listed =
				queryClient.getQueryData<CalendarOperationsListCalendarsResponse>(
					listKey,
				);
			mutate({
				body: {
					urlSegment: urlSegmentFor(),
					displayName: displayName.trim(),
					subscriptionUrl: url.trim(),
					color: nextColor(listed?.items ?? []),
				},
			});
		},
		attempt,
		/** Its outcome has been told. */
		forget,
		/** There is a refusal, and nobody can have read it yet. */
		isUnread,
	};
}
