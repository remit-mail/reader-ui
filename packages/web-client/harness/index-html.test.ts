import assert from "node:assert/strict";
import { once } from "node:events";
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

test("an error after the page has loaded leaves the screen to the app", async () => {
	const window = page();
	await once(window, "load");
	window.dispatchEvent(new window.Event("error"));
	assert.equal(window.document.getElementById("root")?.childElementCount, 0);
});
