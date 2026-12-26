import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { repeatChoices } from "./recurrence.js";

/** Thursday 11 June 2026. */
const DATE = "2026-06-11";

describe("repeatChoices", () => {
	it("derives the monthly choice from the date's own weekday", () => {
		assert.ok(
			repeatChoices(DATE, "").includes("Every month on the second Thursday"),
		);
	});

	it("appends the hour when there is one", () => {
		assert.ok(repeatChoices(DATE, "09:15").includes("Every day, 09:15"));
	});

	it("offers weekdays only when the date is one", () => {
		assert.ok(!repeatChoices("2026-06-13", "").includes("Every weekday"));
	});
});
