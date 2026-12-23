/**
 * The Guests field on the keyboard while its contacts are still on the way.
 * They arrive after a wait and a request, and each new letter empties the list
 * until the next ones do.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { window } from "@remit/test-dom";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { GuestEntry } from "../lib/guest-list.js";
import {
	CalendarGuestsField,
	type GuestSuggestion,
} from "./calendar-guests.js";

const ADA = { email: "ada@northwind.example", name: "Ada Lovelace" };

let root: Root;
let guests: GuestEntry[];
let submitted: number;

beforeEach(() => {
	root = createRoot(document.getElementById("root") as HTMLElement);
	guests = [];
	submitted = 0;
});
afterEach(() => act(async () => root.unmount()));

const offer = (...suggestions: GuestSuggestion[]) =>
	act(async () =>
		root.render(
			createElement(
				"form",
				{
					onSubmit: (event) => {
						event.preventDefault();
						submitted += 1;
					},
				},
				createElement(CalendarGuestsField, {
					value: guests,
					onChange: (next) => {
						guests = next;
					},
					suggestions,
					onQuery: () => undefined,
				}),
				createElement("button", { type: "submit" }, "Save"),
			),
		),
	);

const field = () =>
	document.querySelector("[aria-label=Guests]") as HTMLInputElement;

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

/** A press, and what the browser does with an Enter nobody took. */
const press = (key: string) =>
	act(async () => {
		const passed = field().dispatchEvent(
			new window.KeyboardEvent("keydown", {
				key,
				bubbles: true,
				cancelable: true,
			}),
		);
		if (key === "Enter" && passed) field().form?.requestSubmit();
	});

describe("the Guests field, before its contacts arrive", () => {
	it("keeps the text for the list when the arrow and Enter come first", async () => {
		await offer();
		await type("ada");
		await press("ArrowDown");
		await press("Enter");
		assert.deepEqual([guests, field().value, submitted], [[], "ada", 0]);

		await offer(ADA);
		await press("ArrowDown");
		await press("Enter");
		assert.deepEqual(
			guests.map(({ displayName }) => displayName),
			["Ada Lovelace"],
		);
		assert.equal(submitted, 0);
	});

	it("keeps the text when the highlighted contact goes before Enter", async () => {
		await offer(ADA);
		await type("ada");
		await press("ArrowDown");
		await offer();
		await press("Enter");
		assert.deepEqual([guests, field().value, submitted], [[], "ada", 0]);
	});

	it("still takes a whole address, and names other text as wrong", async () => {
		await offer();
		await type("someone@elsewhere.example");
		await press("ArrowDown");
		await press("Enter");
		assert.equal(guests[0]?.valid, true);

		guests = [];
		await offer();
		await type("nobody");
		await press("Enter");
		assert.equal(guests[0]?.valid, false);
	});
});
