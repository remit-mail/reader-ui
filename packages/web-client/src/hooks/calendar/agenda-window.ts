/** The weeks the agenda reads, and the free time it finds in them. */
import {
	AGENDA_DAYS,
	type BusySpan,
	datesFrom,
	type FreeStretch,
	freeStretchesFromSpans,
	mergeBusySpans,
} from "@remit/ui";
import { isoDate } from "../../lib/calendar-route";
import { addDays, type CalendarWindow, calendarWindow } from "./window";

/**
 * The weeks the agenda's days fall in, in order.
 *
 * They are the week view's own cache entries, so a week either view has read
 * costs the other nothing.
 */
export function agendaWindows(date: string): CalendarWindow[] {
	const weeks = new Map(
		datesFrom(date, AGENDA_DAYS).map((day) => {
			const week = calendarWindow("week", day);
			return [week.from, week];
		}),
	);
	return [...weeks.values()];
}

const MINUTES_IN_DAY = 24 * 60;

const minuteOfInstant = (instant: Date): number =>
	instant.getHours() * 60 + instant.getMinutes();

/**
 * Busy spans as minutes of the days they cross, on the clock this device is
 * reading. The API answers in UTC instants because a busy stretch is an
 * interval rather than a civil date, so the split into days happens here, where
 * the zone the agenda is drawn in is known.
 *
 * A span crossing midnight becomes one entry per day it touches. Each day's
 * entries come back sorted and merged, which is the shape the free-time rule
 * takes.
 */
export function busySpansByDate(
	dates: readonly string[],
	spans: readonly { start: string; end: string }[],
): Map<string, BusySpan[]> {
	const held = new Set(dates);
	const byDate = new Map<string, BusySpan[]>();

	for (const span of spans) {
		const start = new Date(span.start);
		const end = new Date(span.end);
		if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
		if (end.getTime() <= start.getTime()) continue;

		const firstDate = isoDate(start);
		// The instant before the end, so a span ending at midnight belongs to the
		// day it ran through rather than opening an empty entry on the next one.
		const lastDate = isoDate(new Date(end.getTime() - 1));
		for (let date = firstDate; date <= lastDate; date = addDays(date, 1)) {
			if (!held.has(date)) continue;
			const from = date === firstDate ? minuteOfInstant(start) : 0;
			// Read off the end's own day rather than off the loop: a span ending at
			// midnight belongs to the day it ran through, where its end is the end
			// of that day and not minute zero of the next one.
			const to = isoDate(end) === date ? minuteOfInstant(end) : MINUTES_IN_DAY;
			if (to <= from) continue;
			const day = byDate.get(date);
			if (day) day.push({ from, to });
			else byDate.set(date, [{ from, to }]);
		}
	}

	for (const [date, day] of byDate) byDate.set(date, mergeBusySpans(day));
	return byDate;
}

/**
 * The free time on every day given, out of the busy spans the server
 * merged across every calendar. It is `freeStretchesFromSpans` and nothing
 * else: the rule lives in `@remit/ui` beside the list that draws it, so this
 * only decides which spans a day gets.
 */
export function freeStretchesByDate(
	dates: readonly string[],
	spans: readonly { start: string; end: string }[],
): Map<string, FreeStretch[]> {
	const busy = busySpansByDate(dates, spans);
	return new Map(
		dates.map((date) => [
			date,
			freeStretchesFromSpans(date, busy.get(date) ?? []),
		]),
	);
}
