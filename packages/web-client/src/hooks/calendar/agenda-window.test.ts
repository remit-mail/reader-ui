/**
 * The window a day names is a civil date, and the clock time carried on it is
 * the device's own, so every case here is asserted in more than one zone.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { agendaWindows, busySpansByDate } from "./agenda-window.js";
import { calendarWindow, startOfDay } from "./window.js";

const DATE = "2026-06-10";

/** The offset this machine is on, so a fixture reads the same in any zone. */
const offsetOn = (date: string): string => startOfDay(date).slice(19);

const at = (date: string, time: string): string =>
	`${date}T${time}:00${offsetOn(date)}`;

/** The zones a reader's device might be on, asserted so a body cannot pass silently. */
const ZONES = [
	{ name: "UTC", hourAtNoonUtc: 12 },
	{ name: "Europe/Amsterdam", hourAtNoonUtc: 14 },
	{ name: "America/New_York", hourAtNoonUtc: 8 },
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
