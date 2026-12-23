import "@remit/test-dom";
import assert from "node:assert/strict";
import { afterEach, before, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MobileReadingPane } from "./mobile-reading-pane.js";

let root: Root;
let went: string[];

before(() => {
	Object.defineProperty(HTMLElement.prototype, "offsetWidth", { value: 390 });
});

const mail = (name: string) => ({
	from: "Ada",
	subject: name,
	snippet: "",
	onOpen: () => went.push(name),
});

const mount = (props: { swipes?: boolean; atEnd?: boolean } = {}) =>
	act(() =>
		root.render(
			createElement(
				MobileReadingPane,
				{
					id: "open",
					subject: "Subject",
					onBack: () => went.push("back"),
					next: props.atEnd ? undefined : mail("next"),
					previous: mail("previous"),
					swipes: props.swipes,
				},
				createElement("p", { id: "body" }, "body"),
			),
		),
	);

beforeEach(() => {
	const container = document.getElementById("root") as HTMLElement;
	container.innerHTML = "";
	root = createRoot(container);
	went = [];
});

afterEach(() => act(() => root.unmount()));

const touch = (type: string, x: number, y: number, pointerType: string) =>
	act(() => {
		document.getElementById("body")?.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				buttons: type === "pointerup" ? 0 : 1,
				pointerType,
				pointerId: 1,
				clientX: x,
				clientY: y,
			}),
		);
	});

const pause = (ms: number) =>
	act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

/** Rests before it lets go, so only the distance counts. */
const drag = async (
	from: [number, number],
	to: [number, number],
	{ pointerType = "touch", ends = "pointerup" } = {},
) => {
	touch("pointerdown", ...from, pointerType);
	touch(
		"pointermove",
		(from[0] + to[0]) / 2,
		(from[1] + to[1]) / 2,
		pointerType,
	);
	touch("pointermove", ...to, pointerType);
	await pause(50);
	touch(ends, ...to, pointerType);
	await pause(250);
};

describe("a swipe on the reading pane", () => {
	it("opens the next mail to the left and the previous one to the right", async () => {
		mount();
		await drag([300, 200], [100, 205]);
		assert.deepEqual(went, ["next"]);
	});

	it("opens the previous mail to the right, from the edge of the screen too", async () => {
		mount();
		await drag([5, 200], [205, 195]);
		assert.deepEqual(went, ["previous"]);
	});

	it("keeps the mail when the finger lets go early, scrolls or is a mouse", async () => {
		mount();
		await drag([300, 200], [200, 200]);
		await drag([200, 100], [140, 500]);
		await drag([300, 200], [100, 200], { pointerType: "mouse" });
		await drag([300, 200], [100, 200], { ends: "pointercancel" });
		assert.deepEqual(went, []);
	});

	it("keeps the last mail and says that there is no more", async () => {
		mount({ atEnd: true });
		touch("pointerdown", 300, 200, "touch");
		touch("pointermove", 200, 200, "touch");
		touch("pointermove", 100, 200, "touch");
		assert.match(document.body.textContent ?? "", /No more mail/);
		touch("pointerup", 100, 200, "touch");
		await pause(250);
		assert.doesNotMatch(document.body.textContent ?? "", /No more mail/);
		assert.deepEqual(went, []);
	});

	it("brings the mail back when nothing opened, and swipes again", async () => {
		mount();
		const moves = document.getElementById("body")?.parentElement?.parentElement;
		await drag([300, 200], [100, 200]);
		assert.notEqual(moves?.style.transform, "");
		await pause(1050);
		assert.equal(moves?.style.transform, "");
		await drag([300, 200], [100, 200]);
		assert.deepEqual(went, ["next", "next"]);
	});

	it("keeps the mail while a reply is being written", async () => {
		mount({ swipes: false });
		await drag([300, 200], [100, 200]);
		assert.deepEqual(went, []);
	});
});
