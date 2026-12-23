/**
 * The calendar being added from the calendar screen. Reading its address can
 * take half a minute, so it is kept with the app's other writes and not in the
 * form: whoever closes the form, or leaves the calendar, still finds out how it
 * ended when they are back. It is held in memory only.
 */
import type { RemitImapCalendarResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type MutationState,
	useMutationState,
	useQueryClient,
} from "@tanstack/react-query";
import {
	type CreateCalendarVariables,
	useCalendarSubscriptions,
} from "./useCalendarSubscriptions";

const ATTEMPT = {
	mutationKey: ["add-calendar"],
	gcTime: Number.POSITIVE_INFINITY,
};

export function useAddCalendarAttempt() {
	const { subscribe } = useCalendarSubscriptions(ATTEMPT);
	const mutations = useQueryClient().getMutationCache();
	const ours = { mutationKey: ATTEMPT.mutationKey };
	const attempt = useMutationState({
		filters: ours,
		select: ({ state }) =>
			state as MutationState<
				RemitImapCalendarResponse,
				unknown,
				CreateCalendarVariables
			>,
	}).at(-1);
	return {
		subscribe,
		attempt,
		/** Its outcome has been told. */
		forget: () => {
			for (const mutation of mutations.findAll(ours))
				mutations.remove(mutation);
		},
	};
}
