import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mailAgeError, syncMonthsOf } from "./mail-age-field.js";

const limitedTo = (months: string) => ({ limited: true, months });

describe("how much mail an account syncs", () => {
	it("takes the numbers that the server takes", () => {
		for (const months of ["1", " 12 ", "600"])
			assert.equal(mailAgeError(limitedTo(months)), undefined, months);
		for (const months of ["", "0", "601", "1.5", "-3", "1e2", "a year"])
			assert.ok(mailAgeError(limitedTo(months)), months);
	});

	it("is 0 for all mail, whatever number still stands there", () => {
		const allMail = { limited: false, months: "" };
		assert.equal(mailAgeError(allMail), undefined);
		assert.equal(syncMonthsOf(allMail), 0);
		assert.equal(syncMonthsOf(limitedTo(" 12 ")), 12);
	});
});
