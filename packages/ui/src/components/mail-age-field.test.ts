import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { format } from "date-fns";
import { mailAgeError, mailAgeOf, syncFromOf } from "./mail-age-field.js";

const from = (day: string) => ({ limited: true, day });
const zone = process.env.TZ;

describe("how much mail an account syncs", () => {
	afterEach(() => {
		if (zone === undefined) delete process.env.TZ;
		else process.env.TZ = zone;
	});

	it("takes a day from 1970 up to today", () => {
		const today = format(new Date(), "yyyy-MM-dd");
		for (const day of ["1970-01-01", "2025-12-28", today])
			assert.equal(mailAgeError(from(day)), undefined, day);
		for (const day of ["", "0025-12-28", "9999-12-31", "12025-12-28"])
			assert.ok(mailAgeError(from(day)), day);
		assert.equal(mailAgeError({ limited: false, day: "" }), undefined);
	});

	it("is empty for all mail, whatever day still stands there", () => {
		assert.equal(syncFromOf({ limited: false, day: "2025-12-28" }), "");
	});

	it("is the first moment of the day, with the offset of that day", () => {
		for (const [timeZone, day, expected] of [
			["Europe/Amsterdam", "2025-12-28", "2025-12-28T00:00:00+01:00"],
			["Europe/Amsterdam", "2025-07-01", "2025-07-01T00:00:00+02:00"],
			["America/New_York", "2025-12-28", "2025-12-28T00:00:00-05:00"],
			["UTC", "2025-12-28", "2025-12-28T00:00:00+00:00"],
			// The clock goes from 00:00 to 01:00 there.
			["Asia/Beirut", "2025-03-30", "2025-03-30T01:00:00+03:00"],
		] as const) {
			process.env.TZ = timeZone;
			assert.equal(syncFromOf(from(day)), expected);
		}
	});

	it("shows the day that was chosen, also in another time zone", () => {
		process.env.TZ = "America/New_York";
		assert.deepEqual(
			mailAgeOf("2025-12-28T00:00:00+01:00"),
			from("2025-12-28"),
		);
	});
});
