/**
 * Dates, spans and free time.
 *
 * Every function is pure and reads its clock from a parameter, so a story and a
 * test give the same answer.
 */
import { Temporal } from "temporal-polyfill";
import type { CalendarEventData } from "../components/calendar-types.js";

/** The window a free stretch is measured inside. Nobody wants "free 02:00–07:00". */
export const DAY_START_MINUTE = 8 * 60;
export const DAY_END_MINUTE = 22 * 60;

/** Under this a gap is the walk between two rooms, not free time. */
export const FREE_MINUTES = 90;

export function formatMinute(minute: number): string {
	const clamped = Math.max(0, Math.min(24 * 60, Math.round(minute)));
	return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(
		clamped % 60,
	).padStart(2, "0")}`;
}

/** "4h 45m", "2h", "45m". */
export function formatSpan(minutes: number): string {
	const whole = Math.round(minutes);
	if (whole < 60) return `${whole}m`;
	const hours = Math.floor(whole / 60);
	const rest = whole % 60;
	return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function addDays(date: string, days: number): string {
	const cursor = new Date(`${date}T00:00:00Z`);
	cursor.setUTCDate(cursor.getUTCDate() + days);
	return cursor.toISOString().slice(0, 10);
}

export function daysFrom(from: string, to: string): number {
	return Math.round(
		(Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
			86_400_000,
	);
}

export function lastDayOf(event: CalendarEventData): string {
	const start = event.start.slice(0, 10);
	const end = event.end.slice(0, 10);
	if (!event.allDay) return end;
	const last = addDays(end, -1);
	return last < start ? start : last;
}

export function datesBetween(from: string, to: string): string[] {
	const dates: string[] = [];
	for (let cursor = from; cursor <= to; cursor = addDays(cursor, 1))
		dates.push(cursor);
	return dates;
}

export interface FreeStretch {
	date: string;
	startMinute: number;
	endMinute: number;
	minutes: number;
	/** The day has no timed events at all, so the stretch is the whole day. */
	wholeDay: boolean;
}

export interface BusySpan {
	from: number;
	to: number;
}

/**
 * Spans in start order, with anything that runs into its neighbour joined to
 * it. Every reading of busy time goes through this, so a caller never has to
 * know whether the spans it holds were already in order — one meeting split
 * across two calendars and one that ran late are the same shape by the time
 * anything measures free time against them.
 */
export function mergeBusySpans(spans: readonly BusySpan[]): BusySpan[] {
	const sorted = [...spans].sort((a, b) => a.from - b.from);
	const merged: BusySpan[] = [];
	for (const span of sorted) {
		const last = merged[merged.length - 1];
		if (last && span.from <= last.to) {
			last.to = Math.max(last.to, span.to);
			continue;
		}
		merged.push({ ...span });
	}
	return merged;
}

/** Declining an event frees its time, and an all-day one takes no hours. */
export const takesTime = (event: CalendarEventData): boolean =>
	!event.allDay && event.myRsvp !== "declined";

/** The minutes booked between two instants, with time booked twice counted once. */
export function bookedMinutes(
	events: readonly CalendarEventData[],
	from: Date,
	to: Date,
): number {
	const spans = events
		.filter(takesTime)
		.map((event) => ({
			from: Math.max(Date.parse(event.start), from.getTime()),
			to: Math.min(Date.parse(event.end), to.getTime()),
		}))
		.filter((span) => span.to > span.from);
	const booked = mergeBusySpans(spans).reduce(
		(total, span) => total + span.to - span.from,
		0,
	);
	return booked / 60_000;
}

/** When the first event after `now` starts, or Infinity when there is none. */
export const nextStart = (
	events: readonly CalendarEventData[],
	now: Date,
): number =>
	Math.min(
		...events
			.filter(takesTime)
			.map((event) => Date.parse(event.start))
			.filter((start) => start > now.getTime()),
	);

function insideWindow(minute: number): number {
	return Math.min(Math.max(minute, DAY_START_MINUTE), DAY_END_MINUTE);
}

/**
 * The gaps between merged busy spans, inside the window worth calling a day.
 *
 * Both ends of every span are pulled into the window before they are measured,
 * and the cursor only ever moves forward, so an event running past the window
 * cannot stretch a band past it either and a span that ends before it starts —
 * an overnight event, which the editor writes onto one date — cannot leave the
 * cursor where the tail would emit a second band over the first.
 *
 * Spans rather than a day, because busy time is not always drawn: a calendar
 * the reader has unticked, and every calendar the server merges into
 * `/calendar-free-busy`, still take hours out of a Thursday. One rule answers
 * "when am I free" wherever the busy time was measured, so the list and the
 * server cannot disagree about the same afternoon.
 *
 * The spans are put in order and joined here rather than being required that
 * way. The cursor only moves forward, so spans handed over out of order would
 * silently emit a band across time that is booked — a caller cannot be asked to
 * remember a precondition whose only symptom is being told an afternoon is free
 * when it is not.
 */
export function freeStretchesFromSpans(
	date: string,
	spans: readonly BusySpan[],
	minMinutes = FREE_MINUTES,
): FreeStretch[] {
	const busy = mergeBusySpans(spans);
	if (busy.length === 0)
		return [
			{
				date,
				startMinute: DAY_START_MINUTE,
				endMinute: DAY_END_MINUTE,
				minutes: DAY_END_MINUTE - DAY_START_MINUTE,
				wholeDay: true,
			},
		];

	const stretches: FreeStretch[] = [];
	let cursor = DAY_START_MINUTE;
	for (const span of busy) {
		const from = insideWindow(span.from);
		const to = insideWindow(span.to);
		if (from - cursor >= minMinutes)
			stretches.push({
				date,
				startMinute: cursor,
				endMinute: from,
				minutes: from - cursor,
				wholeDay: false,
			});
		cursor = Math.max(cursor, from, to);
	}
	if (DAY_END_MINUTE - cursor >= minMinutes)
		stretches.push({
			date,
			startMinute: cursor,
			endMinute: DAY_END_MINUTE,
			minutes: DAY_END_MINUTE - cursor,
			wholeDay: false,
		});
	return stretches;
}

export interface ClashOptions {
	/** Spans that are not a clash: the candidate itself, or one already answered. */
	ignoreIds?: readonly string[];
}

export interface WallSpan {
	start: string;
	end: string;
}

/**
 * The hours a mail printed, read as times on `sourceZone` and written again on
 * `displayZone` — the clock this calendar stores and draws.
 *
 * A zoneless reading carries an offset it has no right to: 16:00 sits in the
 * fixture on +02:00 because something had to be written there. Once the reader
 * says which clock the mail meant, the wall times are what survive and the
 * instants are recomputed from them, so picking Lisbon moves the event an hour
 * rather than relabelling it. Both zones are arguments; neither is read from
 * the environment.
 *
 * Only the start is converted; the end is the start plus the span the mail
 * printed. Converting both ends independently silently rewrites the length of
 * anything that straddles a transition — an hour of a two-hour meeting is lost
 * across a spring-forward and an hour is invented across a fall-back.
 *
 * A wall time the source zone skips moves forward to the hour that replaced it,
 * and one it repeats takes the first of the two, which is what `compatible`
 * disambiguation means. An all-day value has no clock to read and passes
 * through untouched.
 */
export function wallSpanOn(
	span: WallSpan,
	sourceZone: string,
	displayZone: string,
): WallSpan {
	if (!span.start.includes("T") || !span.end.includes("T"))
		return { start: span.start, end: span.end };
	const printedStart = Temporal.PlainDateTime.from(span.start.slice(0, 19));
	const printedEnd = Temporal.PlainDateTime.from(span.end.slice(0, 19));
	const start = printedStart
		.toZonedDateTime(sourceZone)
		.withTimeZone(displayZone);
	const end = start.add(
		printedStart.until(printedEnd, {
			largestUnit: "minute",
		}),
	);
	return {
		start: start.toString({ timeZoneName: "never" }),
		end: end.toString({ timeZoneName: "never" }),
	};
}

/**
 * Whatever a candidate span runs into, so the clash is named before the answer.
 *
 * A declined event is not a commitment and an all-day banner is not an hour, so
 * neither clashes. Spans are compared as instants, which is why every ISO the
 * fixtures write carries its offset: two events written in different zones are
 * still measured against the same line.
 */
export function clashesWith(
	candidate: { start: string; end: string },
	source: readonly CalendarEventData[],
	{ ignoreIds = [] }: ClashOptions = {},
): CalendarEventData[] {
	const from = Date.parse(candidate.start);
	const to = Date.parse(candidate.end);
	return source.filter((item) => {
		if (!takesTime(item)) return false;
		if (ignoreIds.includes(item.id)) return false;
		return Date.parse(item.start) < to && from < Date.parse(item.end);
	});
}
