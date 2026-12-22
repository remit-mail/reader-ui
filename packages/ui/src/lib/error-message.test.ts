import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatErrorMessage } from "./error-message";

describe("formatErrorMessage", () => {
	it("uses an Error's message", () => {
		assert.equal(
			formatErrorMessage(new Error("imap timed out")),
			"imap timed out",
		);
	});

	it("passes a bare string through", () => {
		assert.equal(formatErrorMessage("nope"), "nope");
	});

	it("reads `message` off a plain object, which is what a rejected fetch body looks like", () => {
		assert.equal(formatErrorMessage({ message: "Bad Gateway" }), "Bad Gateway");
	});

	it("falls back for a shape it cannot read", () => {
		for (const error of [{ status: 500 }, null, { message: 42 }])
			assert.equal(formatErrorMessage(error), "An unexpected error occurred");
	});
});
