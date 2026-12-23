import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import type {
	CalendarColorId,
	CalendarEventData,
	CalendarSlotPick,
	CalendarTaskData,
} from "../components/calendar-types.js";
import type { CalendarEvent } from "../components/reui/event-calendar/event-calendar-types.js";
import {
	addDays,
	type FreeStretch,
	formatMinute,
	formatSpan,
} from "./agenda-time.js";
import { calendarColorValue } from "./calendar-color.js";
import { slotRange } from "./calendar-slot-pick.js";

/** The event being written, drawn where it will land. */
export interface CalendarDraft {
	range: CalendarSlotPick;
	title: string;
	/** The last save failed. */
	unsaved: boolean;
	/** The form is open on it, rather than the small card. */
	inForm: boolean;
}

/** What one block on the calendar stands for. */
export type CalendarEntry =
	| { kind: "event"; event: CalendarEventData }
	| { kind: "task"; task: CalendarTaskData }
	| { kind: "draft"; title: string; unsaved: boolean; inForm: boolean }
	| { kind: "free"; range: CalendarSlotPick; text: string };

export const DRAFT_ID = "draft";

const day = (instant: Date): string => format(instant, "yyyy-MM-dd");

/** The instant a wall clock in `timeZone` reads this date and time. */
export function instantOf(date: string, clock: string, timeZone: string): Date {
	const [year, month, dayOfMonth] = date.split("-").map(Number);
	const [hour, minute] = clock.split(":").map(Number);
	return new Date(
		new TZDate(year, month - 1, dayOfMonth, hour, minute, timeZone).getTime(),
	);
}

/** The range two instants cover, as `timeZone` reads them. */
export function slotPickOf(
	start: Date,
	end: Date,
	allDay: boolean,
	timeZone: string,
): CalendarSlotPick {
	const from = new TZDate(start.getTime(), timeZone);
	const to = new TZDate(end.getTime(), timeZone);
	return allDay
		? {
				date: day(from),
				endDate: addDays(day(to), -1),
				startTime: "",
				endTime: "",
				allDay,
			}
		: {
				date: day(from),
				endDate: day(to),
				startTime: format(from, "HH:mm"),
				endTime: format(to, "HH:mm"),
				allDay,
			};
}

const rangeInstants = (range: CalendarSlotPick, timeZone: string) =>
	range.allDay
		? {
				start: instantOf(range.date, "00:00", timeZone),
				end: instantOf(addDays(range.endDate, 1), "00:00", timeZone),
			}
		: {
				start: instantOf(range.date, range.startTime, timeZone),
				end: instantOf(range.endDate, range.endTime, timeZone),
			};

export interface CalendarEntriesInput {
	events: readonly CalendarEventData[];
	tasks?: readonly CalendarTaskData[];
	/** The stretches nothing is booked in, each a row to start an event from. */
	free?: readonly FreeStretch[];
	draft?: CalendarDraft;
	colorByCalendarId: Readonly<Record<string, CalendarColorId>>;
	canMove?: (eventId: string) => boolean;
	timeZone: string;
}

/** Everything the calendar draws, in the shape Fabric's event calendar takes. */
export function calendarEntries({
	events,
	tasks = [],
	free = [],
	draft,
	colorByCalendarId,
	canMove = () => false,
	timeZone,
}: CalendarEntriesInput): CalendarEvent<CalendarEntry>[] {
	const colorOf = (calendarId: string) =>
		calendarColorValue(colorByCalendarId[calendarId] ?? "cal-1");
	const midnight = (iso: string) =>
		instantOf(iso.slice(0, 10), "00:00", timeZone);

	const entries: CalendarEvent<CalendarEntry>[] = events.map((event) => ({
		id: event.id,
		title: event.title,
		start: event.allDay ? midnight(event.start) : new Date(event.start),
		end: event.allDay ? midnight(event.end) : new Date(event.end),
		allDay: event.allDay,
		color: colorOf(event.calendarId),
		readOnly: !canMove(event.id),
		data: { kind: "event", event },
	}));

	for (const task of tasks) {
		const due = new TZDate(new Date(task.due).getTime(), timeZone);
		const date = task.allDay ? task.due.slice(0, 10) : day(due);
		const title = task.title === "" ? "(No title)" : task.title;
		entries.push({
			id: task.calendarTaskId,
			title: task.allDay
				? `Task: ${title}`
				: `Task: ${title}, due ${format(due, "HH:mm")}`,
			start: midnight(date),
			end: midnight(addDays(date, 1)),
			allDay: true,
			color: colorOf(task.calendarId),
			readOnly: true,
			data: { kind: "task", task },
		});
	}

	for (const stretch of free) {
		const range = slotRange(
			stretch.date,
			stretch.startMinute,
			stretch.endMinute,
		);
		const text = `${formatSpan(stretch.minutes)} free`;
		entries.push({
			id: `free ${stretch.date} ${formatMinute(stretch.startMinute)}`,
			title: text,
			...rangeInstants(range, timeZone),
			readOnly: true,
			data: { kind: "free", range, text },
		});
	}

	if (draft) {
		const title = draft.title === "" ? "New event" : draft.title;
		entries.push({
			id: DRAFT_ID,
			title: draft.inForm ? `Draft: ${title}` : title,
			...rangeInstants(draft.range, timeZone),
			allDay: draft.range.allDay,
			priority: 1,
			data: {
				kind: "draft",
				title,
				unsaved: draft.unsaved,
				inForm: draft.inForm,
			},
		});
	}

	return entries;
}
