/**
 * The clause value on the keyboard while the known senders are still on the
 * way: each new letter empties the list until the next lookup answers.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { window } from "@remit/test-dom";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ClauseEditor } from "./filter-clause-chip.js";
import type { Suggestion } from "./suggest-combobox.js";

const ADA = { value: "ada@northwind.example", label: "Ada Lovelace" };

let root: Root;
let value: string;
let submitted: string[];

beforeEach(() => {
	root = createRoot(document.getElementById("root") as HTMLElement);
	value = "";
	submitted = [];
});
afterEach(() => act(async () => root.unmount()));

const offer = (...suggestions: Suggestion[]) =>
	act(async () =>
		root.render(
			createElement(ClauseEditor, {
				draft: { field: "From", value },
				mode: "add",
				suggestions,
				onChangeValue: (next) => {
					value = next;
				},
				onSubmit: () => submitted.push(value),
			}),
		),
	);

const field = () =>
	document.querySelector("[aria-label='Clause value']") as HTMLInputElement;

const type = (text: string) =>
	act(async () => {
		Object.getOwnPropertyDescriptor(
			HTMLInputElement.prototype,
			"value",
		)?.set?.call(field(), text);
		field().dispatchEvent(
			new window.InputEvent("input", {
				bubbles: true,
				inputType: "insertText",
			}),
		);
	});

const press = (key: string) =>
	act(async () => {
		field().dispatchEvent(
			new window.KeyboardEvent("keydown", {
				key,
				bubbles: true,
				cancelable: true,
			}),
		);
	});

describe("the clause value, while its suggestions load", () => {
	it("waits for them when the arrow and Enter come first", async () => {
		await offer();
		await type("ad");
		await offer();
		await press("ArrowDown");
		await press("Enter");
		assert.deepEqual([submitted, value], [[], "ad"]);

		await offer(ADA);
		await press("ArrowDown");
		await press("Enter");
		assert.deepEqual([submitted, value], [[], "ada@northwind.example"]);
	});

	it("takes the text as typed on a second Enter, and on one without arrows", async () => {
		await offer();
		await type("invoice");
		await offer();
		await press("ArrowDown");
		await press("Enter");
		await press("Enter");
		assert.deepEqual(submitted, ["invoice"]);

		await press("Enter");
		assert.deepEqual(submitted, ["invoice", "invoice"]);
	});
});
