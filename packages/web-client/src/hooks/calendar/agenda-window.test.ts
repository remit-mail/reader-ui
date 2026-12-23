/**
 * The window a day names is a civil date, and the clock time carried on it is
 * the device's own, so every case here is asserted in more than one zone.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { freeStretchesFromSpans } from "@remit/ui";
import {
	agendaWindows,
	bookedMinutesByDate,
	busySpansByDate,
	freeStretchesByDate,
} from "./agenda-window.js";
import { calendarWindow, startOfDay } from "./window.js";

const DATE = "2026-06-10";

/** The offset this machine is on, so a fixture reads the same in any zone. */
const offsetOn = (date: string): string => startOfDay(date).slice(19);

const at = (date: string, time: string): string =>
	`${date}T${time}:00${offsetOn(date)}`;

const clocks = (
	stretches: readonly { startMinute: number; endMinute: number }[],
): string[] =>
	stretches.map(
		(stretch) =>
			`${Math.floor(stretch.startMinute / 60)}–${Math.floor(stretch.endMinute / 60)}`,
	);

/** The zones a reader's device might be on, asserted so a body cannot pass silently. */
const ZONES = [
	{ name: "UTC", hourAtNoonUtc: 12 },
	{ name: "Europe/Amsterdam", hourAtNoonUtc: 14 },
	{ name: "America/New_York", hourAtNoonUtc: 8 },
];

function inZone(name: string, body: () => void): void {
	const before = process.env.TZ;
	try {
		process.env.TZ = name;
		body();
	} finally {
		if (before === undefined) delete process.env.TZ;
		else process.env.TZ = before;
	}
}

function inEveryZone(body: () => void): void {
	for (const zone of ZONES)
		inZone(zone.name, () => {
			assert.equal(
				new Date("2026-06-11T12:00:00Z").getHours(),
				zone.hourAtNoonUtc,
				`the machine never moved to ${zone.name}`,
			);
			body();
		});
}

describe("the weeks the agenda reads", () => {
	it("is the week view's own window for each week its 30 days touch", () => {
		inEveryZone(() => {
			assert.deepEqual(
				agendaWindows(DATE),
				[
					"2026-06-08",
					"2026-06-15",
					"2026-06-22",
					"2026-06-29",
					"2026-07-06",
				].map((monday) => calendarWindow("week", monday)),
			);
		});
	});
});

describe("busy time, split into the days it covers", () => {
	const dates = ["2026-06-10", "2026-06-11", "2026-06-12"];

	it("reads a span as minutes of the day it falls on", () => {
		inEveryZone(() => {
			const byDate = busySpansByDate(dates, [
				{ start: at("2026-06-10", "09:00"), end: at("2026-06-10", "10:30") },
			]);
			assert.deepEqual(byDate.get("2026-06-10"), [{ from: 540, to: 630 }]);
			assert.equal(byDate.get("2026-06-11"), undefined);
		});
	});

	it("gives a span crossing midnight one entry per day it touches", () => {
		inEveryZone(() => {
			const byDate = busySpansByDate(dates, [
				{ start: at("2026-06-10", "22:00"), end: at("2026-06-11", "02:00") },
			]);
			assert.deepEqual(byDate.get("2026-06-10"), [{ from: 1320, to: 1440 }]);
			assert.deepEqual(byDate.get("2026-06-11"), [{ from: 0, to: 120 }]);
		});
	});

	it("leaves no entry on the day a span merely ends at midnight of", () => {
		inEveryZone(() => {
			const byDate = busySpansByDate(dates, [
				{ start: at("2026-06-10", "22:00"), end: at("2026-06-11", "00:00") },
			]);
			assert.deepEqual(byDate.get("2026-06-10"), [{ from: 1320, to: 1440 }]);
			assert.equal(byDate.get("2026-06-11"), undefined);
		});
	});

	it("merges spans that run into each other into the hours they cover", () => {
		inEveryZone(() => {
			const byDate = busySpansByDate(dates, [
				{ start: at("2026-06-10", "11:00"), end: at("2026-06-10", "12:00") },
				{ start: at("2026-06-10", "09:00"), end: at("2026-06-10", "11:30") },
			]);
			assert.deepEqual(byDate.get("2026-06-10"), [{ from: 540, to: 720 }]);
		});
	});

	it("drops a span that is not a stretch of time at all", () => {
		inEveryZone(() => {
			const byDate = busySpansByDate(dates, [
				{ start: at("2026-06-10", "11:00"), end: at("2026-06-10", "11:00") },
				{ start: "not a date", end: at("2026-06-10", "12:00") },
			]);
			assert.equal(byDate.size, 0);
		});
	});

	it("ignores busy time outside the days on screen", () => {
		inEveryZone(() => {
			const byDate = busySpansByDate(dates, [
				{ start: at("2026-07-01", "09:00"), end: at("2026-07-01", "10:00") },
			]);
			assert.equal(byDate.size, 0);
		});
	});
});

describe("free time, off the spans the server merged", () => {
	const dates = ["2026-06-10", "2026-06-11"];

	it("answers every day it is given, including the untouched ones", () => {
		inEveryZone(() => {
			const free = freeStretchesByDate(dates, []);
			assert.deepEqual([...free.keys()], dates);
			assert.equal(free.get("2026-06-11")?.[0].wholeDay, true);
		});
	});

	/**
	 * The reader unticked work, so the list shows nothing on the 10th. They are
	 * still in meetings all morning, and "Free all day" would be the one thing
	 * this view must never say.
	 */
	it("takes hours out of a day the list is drawing nothing on", () => {
		inEveryZone(() => {
			const free = freeStretchesByDate(dates, [
				{ start: at("2026-06-10", "09:00"), end: at("2026-06-10", "12:00") },
				{ start: at("2026-06-10", "13:00"), end: at("2026-06-10", "16:00") },
			]);
			assert.deepEqual(clocks(free.get("2026-06-10") ?? []), ["16–22"]);
			assert.equal(free.get("2026-06-10")?.[0].wholeDay, false);
		});
	});

	it("is the rule `@remit/ui` states, applied to those spans", () => {
		inEveryZone(() => {
			const spans = [{ from: 9 * 60, to: 12 * 60 }];
			const free = freeStretchesByDate(dates, [
				{ start: at("2026-06-10", "09:00"), end: at("2026-06-10", "12:00") },
			]);
			assert.deepEqual(
				free.get("2026-06-10"),
				freeStretchesFromSpans("2026-06-10", spans),
			);
		});
	});
});

describe("the minutes booked on each day", () => {
	it("splits a night at midnight and counts what two spans share once", () => {
		inEveryZone(() => {
			const booked = bookedMinutesByDate(
				["2026-06-10", "2026-06-11", "2026-06-12"],
				[
					{ start: at("2026-06-10", "22:00"), end: at("2026-06-11", "02:00") },
					{ start: at("2026-06-10", "21:00"), end: at("2026-06-10", "23:00") },
				],
			);
			assert.deepEqual(
				[...booked],
				[
					["2026-06-10", 180],
					["2026-06-11", 120],
					["2026-06-12", 0],
				],
			);
		});
	});

	it("counts the hour the clocks repeat", () => {
		inZone("Europe/Amsterdam", () => {
			const booked = bookedMinutesByDate(
				["2026-10-24", "2026-10-25"],
				[{ start: "2026-10-25T00:15:00Z", end: "2026-10-25T01:15:00Z" }],
			);
			assert.deepEqual(
				[...booked],
				[
					["2026-10-24", 0],
					["2026-10-25", 60],
				],
			);
		});
	});

	it("splits a night at a midnight the clocks skip", () => {
		inZone("America/Santiago", () => {
			const booked = bookedMinutesByDate(
				["2026-09-05", "2026-09-06"],
				[{ start: "2026-09-06T03:00:00Z", end: "2026-09-06T05:00:00Z" }],
			);
			assert.deepEqual(
				[...booked],
				[
					["2026-09-05", 60],
					["2026-09-06", 60],
				],
			);
		});
	});
});
