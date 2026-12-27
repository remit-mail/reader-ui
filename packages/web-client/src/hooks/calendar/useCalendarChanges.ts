/**
 * The changes to events of connected calendars that are on their way to the
 * provider, and those that were put back because they didn't arrive.
 */
import { calendarChangeOperationsListOpenCalendarChangesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { calendarChangeOperationsListOpenCalendarChanges } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapOpenCalendarChange,
	RemitImapOpenCalendarChangeList,
} from "@remit/api-http-client/types.gen.ts";
import { queryOptions } from "@tanstack/react-query";
import { invalidateAnswered } from "./useCalendarSuggestions";

type Change = RemitImapOpenCalendarChange;

export const isOnItsWay = ({ change }: Change): boolean =>
	change.state === "Pending";

const has = (changes: readonly Change[], { change }: Change): boolean =>
	changes.some((other) => other.change.changeId === change.changeId);

/** One arrived or was put back since, so its event isn't what the app holds. */
const hasSettled = (
	before: readonly Change[],
	now: readonly Change[],
): boolean => {
	const onTheirWay = now.filter(isOnItsWay);
	return (
		before.some((one) => isOnItsWay(one) && !has(onTheirWay, one)) ||
		now.some((one) => !isOnItsWay(one) && !has(before, one))
	);
};

/** It also asks again for the events and the invitations once a change settled. */
export const calendarChangesOptions = () => {
	const queryKey = calendarChangeOperationsListOpenCalendarChangesQueryKey();
	return queryOptions({
		queryKey,
		queryFn: async ({ client, signal }) => {
			const { data } = await calendarChangeOperationsListOpenCalendarChanges({
				signal,
				throwOnError: true,
			});
			const before =
				client.getQueryData<RemitImapOpenCalendarChangeList>(queryKey);
			if (before && hasSettled(before.items, data.items))
				void invalidateAnswered(client);
			return data;
		},
	});
};
