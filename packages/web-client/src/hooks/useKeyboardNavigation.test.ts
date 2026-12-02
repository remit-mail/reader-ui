import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { useKeyboardNavigation } from "./useKeyboardNavigation";

let harness: DomHarness | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
});

it("leaves a key the focused element consumed to that element", () => {
	// Escape on a search chip returns focus to the text; it must not also close
	// the composer behind the field.
	const fired: string[] = [];
	function Harness() {
		useKeyboardNavigation({
			bindings: [{ key: "Escape", handler: () => fired.push("Escape") }],
		});
		return createElement("button", {
			type: "button",
			onKeyDown: (event: { preventDefault: () => void }) =>
				event.preventDefault(),
		});
	}
	harness = createDomHarness();
	harness.render(createElement(Harness));
	const chip = harness.query("button");
	assert.ok(chip);
	harness.dispatch(
		chip,
		new KeyboardEvent("keydown", {
			key: "Escape",
			bubbles: true,
			cancelable: true,
		}),
	);
	assert.deepEqual(fired, []);
});
