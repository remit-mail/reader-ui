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

test("the mail search and a checkbox are not typed text", () => {
	const search = document.createElement("input");
	search.dataset.ownUpdateGuard = "";
	type(search, "invoice");
	assert.equal(holdsTypedText(), false);
	const box = document.createElement("input");
	box.type = "checkbox";
	type(box, "on");
	assert.equal(holdsTypedText(), false);
});
