import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const page = () =>
	new JSDOM(readFileSync(new URL("./index.html", import.meta.url), "utf8"), {
		runScripts: "dangerously",
	}).window;

test("a script that does not arrive leaves a page with a way back", () => {
	const { document, Event } = page();
	document
		.querySelector('script[type="module"]')
		?.dispatchEvent(new Event("error"));
	assert.match(document.body.textContent ?? "", /Remit could not start/);
	assert.equal(document.querySelector("#root a")?.textContent, "Retry");
});

test("a later error leaves the app on the screen", () => {
	const { document, Event, dispatchEvent } = page();
	const root = document.getElementById("root");
	root?.append("The app");
	dispatchEvent(new Event("error"));
	assert.equal(root?.textContent, "The app");
});
