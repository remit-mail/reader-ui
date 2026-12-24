import assert from "node:assert/strict";
import { test } from "node:test";
import "../test-support/dom";

const { pageError } = await import("./lost-script");

test("a script that did not arrive is a lost connection to the person", () => {
	const error = new TypeError("Cannot read properties of undefined");
	assert.equal(pageError(error), error);
	window.dispatchEvent(new window.Event("vite:preloadError"));
	assert.equal(pageError(error), "Check your connection and try again.");
});
