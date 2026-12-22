import type { CalendarSlotPick } from "../components/calendar-types.js";
import { addDays, formatMinute } from "./agenda-time.js";
import { addMinutesToClock } from "./event-phrase.js";

/** How long a new event is when nobody said. */
const DRAFT_MINUTES = 60;

/** The shortest range the grid gives. */
const SNAP_MINUTES = 15;

const MINUTES_PER_DAY = 1440;

/** A range on one day from minutes, rolling an end at midnight onto the next day. */
export function slotRange(
	date: string,
	startMinute: number,
	endMinute: number,
): CalendarSlotPick {
	const atMidnight = endMinute >= MINUTES_PER_DAY;
	return {
		date,
		endDate: atMidnight ? addDays(date, 1) : date,
		startTime: formatMinute(startMinute),
		endTime: atMidnight ? "00:00" : formatMinute(endMinute),
		allDay: false,
	};
}

/** A new event from a minute of a day, an hour long. */
export function clickRange(date: string, minute: number): CalendarSlotPick {
	return slotRange(date, minute, minute + DRAFT_MINUTES);
}

/**
 * The range a finger picked. Held still it marks the shortest one there is,
 * which asks for an event there and not for one that short.
 */
export function heldRange(range: CalendarSlotPick): CalendarSlotPick {
	const { date, startTime, endTime, allDay } = range;
	if (allDay || addMinutesToClock(startTime, SNAP_MINUTES) !== endTime)
		return range;
	const [hour, minute] = startTime.split(":").map(Number);
	return clickRange(date, hour * 60 + minute);
}
