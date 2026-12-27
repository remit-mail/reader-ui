/**
 * The calendar being added, from the calendar screen or from Settings. Reading
 * its address can take half a minute, so it is kept with the app's other writes
 * and not in the form: whoever closes the form, or leaves the page, still finds
 * out how it ended when they are back. It is held in memory only, and only the
 * current attempt is, because it holds the secret address.
 */
import type { RemitImapCalendarResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type MutationState,
	useMutationState,
	useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";
import {
	ADD_CALENDAR_KEY,
	type CreateCalendarVariables,
	useCalendarSubscriptions,
} from "./useCalendarSubscriptions";

/** Nobody has read a refusal before it was on the screen this long. */
export const REFUSAL_READ_AFTER = 1_000;

const ours = { mutationKey: ADD_CALENDAR_KEY };

/** `isFormShown`: the form is on the screen, and a refusal with it. */
export function useAddCalendarAttempt(isFormShown: boolean) {
	const { subscribe, forgetSubscribe } = useCalendarSubscriptions();
	const mutations = useQueryClient().getMutationCache();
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
		forgetSubscribe();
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
		subscribe: (request: Parameters<typeof subscribe>[0]) => {
			forget();
			subscribe(request);
		},
		attempt,
		/** Its outcome has been told. */
		forget,
		/** There is a refusal, and nobody can have read it yet. */
		isUnread,
	};
}
