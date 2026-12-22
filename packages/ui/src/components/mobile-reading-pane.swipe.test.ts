import "@remit/test-dom";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MobileReadingPane } from "./mobile-reading-pane.js";

let root: Root;
let went: string[];

beforeEach(() => {
	const container = document.getElementById("root") as HTMLElement;
	container.innerHTML = "";
	root = createRoot(container);
	went = [];
	act(() =>
		root.render(
			createElement(
				MobileReadingPane,
				{
					thread: { subject: "Subject", messages: [] },
					onBack: () => went.push("back"),
					onSwipeNext: () => went.push("next"),
					onSwipePrevious: () => went.push("previous"),
				},
				createElement("p", { id: "body" }, "body"),
			),
		),
	);
});

afterEach(() => act(() => root.unmount()));

function drag(
	from: [number, number],
	to: [number, number],
	pointerType = "touch",
) {
	const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
	for (const [type, [clientX, clientY]] of [
		["pointerdown", from],
		["pointermove", middle],
		["pointermove", to],
		["pointerup", to],
	] as const)
		act(() => {
			document.getElementById("body")?.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					buttons: type === "pointerup" ? 0 : 1,
					pointerType,
					pointerId: 1,
					clientX,
					clientY,
				}),
			);
		});
}

describe("a swipe on the reading pane", () => {
	it("goes to the next message or the previous one, from the edge too", () => {
		drag([300, 200], [100, 205]);
		drag([100, 200], [300, 195]);
		drag([5, 200], [200, 200]);
		assert.deepEqual(went, ["next", "previous", "previous"]);
	});

	it("goes nowhere when it is short, a scroll or a mouse drag", () => {
		drag([200, 200], [170, 200]);
		drag([200, 100], [140, 500]);
		drag([300, 200], [100, 200], "mouse");
		assert.deepEqual(went, []);
	});
});
