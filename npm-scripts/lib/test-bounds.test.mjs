import assert from "node:assert/strict";
import { test } from "node:test";
import {
	LOCAL_TEST_CONCURRENCY,
	nodeTestArgs,
	testConcurrency,
} from "./test-bounds.mjs";

test("CI adds no argument to the node --test command line", () => {
	assert.equal(testConcurrency({ CI: "true" }), null);
	assert.deepEqual(nodeTestArgs({ CI: "true" }), []);
});

test("a developer machine is bounded", () => {
	assert.equal(testConcurrency({}), LOCAL_TEST_CONCURRENCY);
	assert.deepEqual(nodeTestArgs({}), [
		`--test-concurrency=${LOCAL_TEST_CONCURRENCY}`,
	]);
});

test("the bound has an override, usable on CI too", () => {
	assert.equal(testConcurrency({ NODE_TEST_CONCURRENCY: "6" }), 6);
	assert.deepEqual(nodeTestArgs({ CI: "true", NODE_TEST_CONCURRENCY: "1" }), [
		"--test-concurrency=1",
	]);
});

test("an override that is not a number falls through to the default", () => {
	assert.equal(
		testConcurrency({ CI: "true", NODE_TEST_CONCURRENCY: "" }),
		null,
	);
});

test("an override below one is clamped rather than disabling the runner", () => {
	assert.equal(testConcurrency({ NODE_TEST_CONCURRENCY: "0" }), 1);
});
