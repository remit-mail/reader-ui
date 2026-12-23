import assert from "node:assert/strict";
import { test } from "node:test";
import { type SearchAnswer, searchAnswer } from "./search-answer";

const cases: [answered: string, typed: string, SearchAnswer][] = [
	["", "", "answered"],
	["", "i", "waiting"],
	["invoice", "invoice", "answered"],
	["invoice", "Invoice ", "answered"],
	["in", "invoice", "kept"],
	["invoice", "invo", "kept"],
	["invoice", "dinner", "waiting"],
	["invoice", "invitation", "waiting"],
	["invoice", "", "answered"],
];

for (const [answered, typed, expected] of cases)
	test(`"${typed}" over the answer to "${answered}" is ${expected}`, () => {
		assert.equal(searchAnswer(answered, typed), expected);
	});
