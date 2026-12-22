/**
 * Every number is worked out by hand. The suite runs in whatever zone the
 * machine is in, so anything that would answer differently in Los Angeles than
 * in Amsterdam is asserted in more than one.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CalendarEventData } from "../components/calendar-types.js";
import {
	addDays,
	bookedMinutes,
	clashesWith,
	datesBetween,
	formatMinute,
	formatSpan,
	freeStretchesFromSpans,
	nextStart,
	wallSpanOn,
} from "./agenda-time.js";

const HOME_ZONE = "Europe/Amsterdam";
const TODAY = "2026-06-10";

/** Every offset the fixtures print, so instants never depend on the machine. */
const OFFSET = "+02:00";

function event(
	id: string,
	date: string,
	from: string,
	to: string,
	extra: Partial<CalendarEventData> = {},
): CalendarEventData {
	return {
		id,
		calendarId: "c1",
		title: id,
		start: `${date}T${from}:00${OFFSET}`,
		end: `${date}T${to}:00${OFFSET}`,
		allDay: false,
		location: "",
		notes: "",
		attendees: [],
		myRsvp: "accepted",
		threadId: "",
		threadSubject: "",
		timeZone: HOME_ZONE,
		zoneCertainty: "explicit",
		recurrenceRule: "",
		seriesId: "",
		seriesException: false,
		status: "confirmed",
		...extra,
	};
}

function banner(id: string, from: string, to: string): CalendarEventData {
	return {
		...event(id, from, "00", "00"),
		start: from,
		end: to,
		allDay: true,
	};
}

function clocks(
	stretches: { startMinute: number; endMinute: number }[],
): string[] {
	return stretches.map(
		(stretch) =>
			`${formatMinute(stretch.startMinute)}–${formatMinute(stretch.endMinute)}`,
	);
}

/** The zones the machine might be in, asserted so a body cannot pass silently. */
const ZONES = [
	{ name: "UTC", hourAtNoonUtc: 12 },
	{ name: "Pacific/Kiritimati", hourAtNoonUtc: 2 },
	{ name: "America/Los_Angeles", hourAtNoonUtc: 5 },
];

function inEveryZone(body: () => void): void {
	const before = process.env.TZ;
	try {
		for (const zone of ZONES) {
			process.env.TZ = zone.name;
			assert.equal(
				new Date("2026-06-11T12:00:00Z").getHours(),
				zone.hourAtNoonUtc,
				`the machine never moved to ${zone.name}`,
			);
			body();
		}
	} finally {
		if (before === undefined) delete process.env.TZ;
		else process.env.TZ = before;
	}
}

/**
 * The same rule, measured off spans nobody drew. `/calendar-free-busy` merges
 * every calendar the reader holds, so the answer to "am I free" has to come out
 * of that rather than out of the rows on screen — and it has to be the answer
 * the rows would have given, or the list and the server disagree about one
 * afternoon.
 */
describe("freeStretchesFromSpans", () => {
	it("takes hours out of a day nothing on the list is booked in", () => {
		const busy = [
			{ from: 9 * 60, to: 12 * 60 },
			{ from: 13 * 60, to: 16 * 60 },
		];
		assert.deepEqual(clocks(freeStretchesFromSpans("2026-06-11", busy)), [
			"16:00–22:00",
		]);
	});

	it("reads no spans at all as free all day", () => {
		const [whole] = freeStretchesFromSpans("2026-06-11", []);
		assert.equal(whole.wholeDay, true);
		assert.deepEqual(clocks([whole]), ["08:00–22:00"]);
	});

	/**
	 * The cursor only moves forward, so spans arriving out of order used to emit
	 * a band across time that is booked. A caller cannot be asked to remember a
	 * precondition whose only symptom is being told an afternoon is free.
	 */
	it("orders and joins the spans it was given, however they arrive", () => {
		const scrambled = [
			{ from: 13 * 60, to: 16 * 60 },
			{ from: 9 * 60, to: 12 * 60 },
			{ from: 11 * 60, to: 13 * 60 },
		];
		assert.deepEqual(clocks(freeStretchesFromSpans("2026-06-11", scrambled)), [
			"16:00–22:00",
		]);
	});

	it("clips a span that runs past the window the day is measured inside", () => {
		assert.deepEqual(
			clocks(freeStretchesFromSpans("2026-06-11", [{ from: 0, to: 9 * 60 }])),
			["09:00–22:00"],
		);
	});
});

describe("clashesWith", () => {
	const source = [
		event("evt_standup", TODAY, "09:00", "09:15"),
		event("evt_roadmap", TODAY, "10:00", "11:30"),
		event("evt_incident", TODAY, "10:30", "12:00"),
		event("evt_1to1", TODAY, "11:00", "11:20"),
	];

	it("names what a candidate runs into", () => {
		assert.deepEqual(
			clashesWith(
				{
					start: `${TODAY}T11:00:00${OFFSET}`,
					end: `${TODAY}T11:30:00${OFFSET}`,
				},
				source,
			).map((item) => item.id),
			["evt_roadmap", "evt_incident", "evt_1to1"],
		);
	});

	it("lets one span end where the next begins", () => {
		assert.deepEqual(
			clashesWith(
				{
					start: `${TODAY}T09:15:00${OFFSET}`,
					end: `${TODAY}T09:45:00${OFFSET}`,
				},
				source,
			),
			[],
		);
	});

	it("skips an all-day banner and a declined invitation", () => {
		const declined = event("evt_declined", TODAY, "14:00", "15:00", {
			myRsvp: "declined",
		});
		const candidate = {
			start: `${TODAY}T14:15:00${OFFSET}`,
			end: `${TODAY}T14:45:00${OFFSET}`,
		};
		assert.deepEqual(clashesWith(candidate, [declined]), []);
		assert.deepEqual(
			clashesWith(candidate, [banner("evt_banner", TODAY, "2026-06-12")]),
			[],
		);
	});

	it("keeps a span it was told to ignore out of its own verdict", () => {
		const candidate = source[1];
		assert.ok(
			clashesWith(candidate, source).some((item) => item.id === candidate.id),
		);
		assert.deepEqual(
			clashesWith(candidate, source, { ignoreIds: [candidate.id] }).map(
				(item) => item.id,
			),
			["evt_incident", "evt_1to1"],
		);
	});

	it("answers the same in every machine zone, off the offsets it is given", () => {
		const abroad = {
			...event("evt_abroad", TODAY, "00", "00"),
			start: `${TODAY}T17:30:00+05:30`,
			end: `${TODAY}T18:30:00+05:30`,
		};
		const home = {
			start: `${TODAY}T14:30:00${OFFSET}`,
			end: `${TODAY}T15:30:00${OFFSET}`,
		};
		const later = {
			start: `${TODAY}T15:00:00${OFFSET}`,
			end: `${TODAY}T16:00:00${OFFSET}`,
		};

		inEveryZone(() => {
			assert.deepEqual(
				clashesWith(home, [abroad]).map((item) => item.id),
				["evt_abroad"],
			);
			assert.deepEqual(clashesWith(later, [abroad]), []);
		});
	});
});

describe("a clock the mail never named", () => {
	const printed = {
		start: "2026-06-17T16:00:00+02:00",
		end: "2026-06-17T17:00:00+02:00",
	};

	it("reads the printed hour on the zone that was picked, wherever the machine is", () => {
		inEveryZone(() => {
			assert.deepEqual(wallSpanOn(printed, "Europe/Lisbon", HOME_ZONE), {
				start: "2026-06-17T17:00:00+02:00",
				end: "2026-06-17T18:00:00+02:00",
			});
			assert.deepEqual(wallSpanOn(printed, HOME_ZONE, HOME_ZONE), printed);
		});
	});

	it("keeps whole-hour arithmetic away from the zones that are not on it", () => {
		assert.equal(
			wallSpanOn(printed, "Asia/Kathmandu", HOME_ZONE).start,
			"2026-06-17T12:15:00+02:00",
		);
	});

	it("carries the printed length over a spring-forward instead of losing an hour", () => {
		const booked = wallSpanOn(
			{ start: "2026-03-29T01:30:00+00:00", end: "2026-03-29T03:30:00+00:00" },
			"Europe/Lisbon",
			HOME_ZONE,
		);
		assert.deepEqual(booked, {
			start: "2026-03-29T03:30:00+02:00",
			end: "2026-03-29T05:30:00+02:00",
		});
	});

	it("leaves an all-day value alone, having no clock to read", () => {
		assert.deepEqual(
			wallSpanOn(
				{ start: "2026-06-19", end: "2026-06-23" },
				"Europe/Lisbon",
				HOME_ZONE,
			),
			{ start: "2026-06-19", end: "2026-06-23" },
		);
	});
});

describe("labels and arithmetic", () => {
	it("says hours and minutes the way a person would", () => {
		assert.equal(formatSpan(45), "45m");
		assert.equal(formatSpan(120), "2h");
		assert.equal(formatSpan(285), "4h 45m");
	});

	it("clamps a clock to the day it belongs to", () => {
		assert.equal(formatMinute(-30), "00:00");
		assert.equal(formatMinute(9 * 60 + 5), "09:05");
		assert.equal(formatMinute(30 * 60), "24:00");
	});

	it("walks dates across a month boundary", () => {
		assert.equal(addDays("2026-06-30", 1), "2026-07-01");
		assert.equal(addDays("2026-06-01", -1), "2026-05-31");
		assert.deepEqual(datesBetween("2026-06-30", "2026-07-02"), [
			"2026-06-30",
			"2026-07-01",
			"2026-07-02",
		]);
	});
});

describe("bookedMinutes", () => {
	const from = new Date(`${TODAY}T00:00:00${OFFSET}`);
	const to = new Date(`2026-06-11T00:00:00${OFFSET}`);

	it("counts an hour two events share once", () => {
		const events = [
			event("a", TODAY, "10:00", "11:30"),
			event("b", TODAY, "11:00", "12:00"),
			event("c", TODAY, "15:00", "15:15"),
		];
		assert.equal(bookedMinutes(events, from, to), 135);
	});

	it("counts only the part of a night that falls on the day", () => {
		const night = event("night", TODAY, "22:00", "23:00", {
			end: `2026-06-11T06:00:00${OFFSET}`,
		});
		assert.equal(bookedMinutes([night], from, to), 120);
	});

	it("leaves out what was declined and what takes the whole day", () => {
		const events = [
			event("no", TODAY, "10:00", "11:00", { myRsvp: "declined" }),
			banner("fair", TODAY, "2026-06-11"),
		];
		assert.equal(bookedMinutes(events, from, to), 0);
	});
});

describe("nextStart", () => {
	const now = new Date(`${TODAY}T10:40:00${OFFSET}`);

	it("passes over what is running, declined or on all day", () => {
		const events = [
			event("later", TODAY, "16:00", "17:00"),
			event("running", TODAY, "10:00", "11:30"),
			event("no", TODAY, "11:00", "12:00", { myRsvp: "declined" }),
			event("next", TODAY, "14:00", "15:00"),
			banner("fair", "2026-06-11", "2026-06-12"),
		];
		assert.equal(
			nextStart(events, now),
			Date.parse(`${TODAY}T14:00:00${OFFSET}`),
		);
	});

	it("is never when nothing follows", () => {
		assert.equal(nextStart([], now), Number.POSITIVE_INFINITY);
	});
});
