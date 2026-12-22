import {
	AGENDA_DAYS,
	type CalendarEventData,
	datesBetween,
	datesFrom,
	type FreeStretch,
	lastDayOf,
} from "@remit/ui";
import { useMemo } from "react";
import { isoDate } from "../../lib/calendar-route";
import { agendaWindows, freeStretchesByDate } from "./agenda-window";
import { useCalendarFreeBusyWeeks } from "./useCalendarFreeBusy";

export interface AgendaFreeTime {
	free: FreeStretch[];
	/** An unanswered week drawn now would read as a week with nothing in it. */
	isLoading: boolean;
	error: unknown;
	refetch: () => void;
}

/**
 * The free time in the days the agenda lists, measured over every calendar the
 * reader holds and not only the ones on the list. Today is always listed;
 * another day only when it holds an event.
 */
export function useAgendaFreeTime(
	date: string,
	events: readonly CalendarEventData[],
	enabled: boolean,
): AgendaFreeTime {
	const { spans, pendingWindows, error, refetch } = useCalendarFreeBusyWeeks(
		enabled ? agendaWindows(date) : [],
	);
	const today = isoDate(new Date());
	const free = useMemo(() => {
		if (!enabled) return [];
		const listed = new Set([
			today,
			...events.flatMap((event) =>
				datesBetween(event.start.slice(0, 10), lastDayOf(event)),
			),
		]);
		return [
			...freeStretchesByDate(
				datesFrom(date, AGENDA_DAYS).filter((day) => listed.has(day)),
				spans,
			).values(),
		].flat();
	}, [enabled, today, date, events, spans]);

	return { free, isLoading: pendingWindows.size > 0, error, refetch };
}
