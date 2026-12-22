import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { holdsTypedText, trackTypedText } from "./typed-text";

trackTypedText();

const type = (field: HTMLInputElement | HTMLTextAreaElement, text: string) => {
	document.body.append(field);
	field.value = text;
	field.dispatchEvent(new Event("input", { bubbles: true }));
};

afterEach(() => {
	document.body.replaceChildren();
	window.history.replaceState(null, "", "/");
});

test("typed text holds the page until the field empties or closes", () => {
	const field = document.createElement("textarea");
	assert.equal(holdsTypedText(), false);
	type(field, "half a sentence");
	assert.equal(holdsTypedText(), true);
	type(field, "");
	assert.equal(holdsTypedText(), false);
	type(field, "again");
	field.remove();
	assert.equal(holdsTypedText(), false);
});

test("a search the address holds and a checkbox do not hold the page", () => {
	const search = document.createElement("input");
	type(search, "from:ada invoice");
	assert.equal(holdsTypedText(), true, "the address does not have it yet");
	window.history.replaceState(null, "", "/mail/inbox?q=from%3Aada+invoice");
	assert.equal(holdsTypedText(), false);
	const box = document.createElement("input");
	box.type = "checkbox";
	type(box, "on");
	assert.equal(holdsTypedText(), false);
});
