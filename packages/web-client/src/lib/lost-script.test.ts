import assert from "node:assert/strict";
import { test } from "node:test";
import "../test-support/dom";

const { ApiError } = await import("./api");
const { pageError } = await import("./lost-script");

test("a script that did not arrive is a lost connection to the person", () => {
	const error = new TypeError("Cannot read properties of undefined");
	assert.equal(pageError(error), error);
	window.dispatchEvent(new window.Event("vite:preloadError"));
	assert.equal(pageError(error), "Check your connection and try again.");
});

test("the server's own words stay after a script was lost", () => {
	window.dispatchEvent(new window.Event("vite:preloadError"));
	const ended = new ApiError("Your session has ended", 401);
	assert.equal(pageError(ended), ended);
});
