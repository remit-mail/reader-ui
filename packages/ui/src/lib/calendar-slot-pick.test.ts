import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clickRange, heldRange, slotRange } from "./calendar-slot-pick.js";

describe("clickRange", () => {
	it("starts where it was asked to and lasts an hour", () => {
		assert.deepEqual(clickRange("2026-06-10", 870), {
			date: "2026-06-10",
			endDate: "2026-06-10",
			startTime: "14:30",
			endTime: "15:30",
			allDay: false,
		});
	});

	it("ends the last hour of a day at midnight on the next", () => {
		assert.deepEqual(clickRange("2026-06-30", 1380), {
			date: "2026-06-30",
			endDate: "2026-07-01",
			startTime: "23:00",
			endTime: "00:00",
			allDay: false,
		});
	});
});

describe("heldRange", () => {
	it("gives a finger held still an hour and keeps a dragged range", () => {
		assert.deepEqual(
			heldRange(slotRange("2026-06-10", 870, 885)),
			clickRange("2026-06-10", 870),
		);
		const dragged = slotRange("2026-06-10", 870, 900);
		assert.equal(heldRange(dragged), dragged);
	});
});
