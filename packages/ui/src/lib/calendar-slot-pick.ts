import type { CalendarSlotPick } from "../components/calendar-types.js";
import { addDays, formatMinute } from "./agenda-time.js";

/** How long a new event is when nobody said. */
const DRAFT_MINUTES = 60;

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
