import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { stepsAround } from "./flow-steps.js";

const steps = [
	{ title: "File", description: "Pick it" },
	{ title: "Review", description: "Read it" },
	{ title: "Folders", description: "Wait" },
];

const reasons = (activeStep: number, acted?: boolean) =>
	stepsAround(steps, activeStep, acted).map((step) => step.blockedReason);

describe("stepsAround", () => {
	it("opens the steps behind the active one and holds the ones after it", () => {
		assert.deepEqual(reasons(1), [
			undefined,
			undefined,
			"Finish “Review” first.",
		]);
	});

	it("closes the steps behind once the flow has acted", () => {
		assert.deepEqual(reasons(2, true), [
			"Already done.",
			"Already done.",
			undefined,
		]);
	});
});
