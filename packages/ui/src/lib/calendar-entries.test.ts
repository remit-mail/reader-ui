import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type {
	CalendarEventData,
	CalendarTaskData,
} from "../components/calendar-types.js";
import { calendarEntries, instantOf, slotPickOf } from "./calendar-entries.js";
import { slotRange } from "./calendar-slot-pick.js";

/** A zone no CI machine runs in, with its clock change on 5 April 2026. */
const ZONE = "Australia/Sydney";

const event = (extra: Partial<CalendarEventData>): CalendarEventData => ({
	id: "evt",
	calendarId: "work",
	title: "Review",
	start: "2026-06-10T09:00:00+10:00",
	end: "2026-06-10T10:00:00+10:00",
	allDay: false,
	location: "",
	notes: "",
	attendees: [],
	myRsvp: "accepted",
	threadId: "",
	threadSubject: "",
	timeZone: ZONE,
	zoneCertainty: "explicit",
	recurrenceRule: "",
	seriesId: "",
	seriesException: false,
	status: "confirmed",
	...extra,
});

const entriesOf = (
	input: Partial<Parameters<typeof calendarEntries>[0]>,
): ReturnType<typeof calendarEntries> =>
	calendarEntries({
		events: [],
		colorByCalendarId: { work: "cal-3" },
		timeZone: ZONE,
		...input,
	});

describe("slotPickOf", () => {
	it("reads two instants on the calendar's zone, not the machine's", () => {
		assert.deepEqual(
			slotPickOf(
				new Date("2026-06-09T23:00:00Z"),
				new Date("2026-06-10T00:30:00Z"),
				false,
				ZONE,
			),
			{
				date: "2026-06-10",
				endDate: "2026-06-10",
				startTime: "09:00",
				endTime: "10:30",
				allDay: false,
			},
		);
	});

	it("ends an all-day range on its last day, across a clock change", () => {
		assert.deepEqual(
			slotPickOf(
				instantOf("2026-04-04", "00:00", ZONE),
				instantOf("2026-04-07", "00:00", ZONE),
				true,
				ZONE,
			),
			{
				date: "2026-04-04",
				endDate: "2026-04-06",
				startTime: "",
				endTime: "",
				allDay: true,
			},
		);
	});
});

describe("calendarEntries", () => {
	it("puts an all-day event on the zone's own midnights", () => {
		const [entry] = entriesOf({
			events: [event({ allDay: true, start: "2026-04-05", end: "2026-04-06" })],
		});
		assert.deepEqual(entry.start, new Date("2026-04-04T13:00:00Z"));
		assert.deepEqual(entry.end, new Date("2026-04-05T14:00:00Z"));
	});

	it("lets only an event the caller names be moved", () => {
		const [fixed, movable] = entriesOf({
			events: [event({ id: "fixed" }), event({ id: "movable" })],
			canMove: (id) => id === "movable",
		});
		assert.equal(fixed.readOnly, true);
		assert.equal(movable.readOnly, false);
	});

	it("lists a task on the day it is due and names the hour", () => {
		const task: CalendarTaskData = {
			calendarTaskId: "task",
			calendarId: "work",
			title: "File the report",
			due: "2026-06-09T23:00:00Z",
			allDay: false,
			completed: false,
		};
		const [entry] = entriesOf({ tasks: [task] });
		assert.equal(entry.title, "Task: File the report, due 09:00");
		assert.deepEqual(entry.start, new Date("2026-06-09T14:00:00Z"));
		assert.equal(entry.allDay, true);
	});

	it("draws an untitled draft as a new event over its range", () => {
		const [entry] = entriesOf({
			draft: {
				range: slotRange("2026-06-10", 9 * 60, 10 * 60),
				title: "",
				unsaved: false,
				inForm: false,
			},
		});
		assert.equal(entry.title, "New event");
		assert.deepEqual(entry.start, new Date("2026-06-09T23:00:00Z"));
		assert.deepEqual(entry.end, new Date("2026-06-10T00:00:00Z"));
	});
});
