/** Which words a refused calendar address gets, in every language the app has. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import type { TFunction } from "i18next";
import { failureText } from "./CalendarSubscribeForm";

const wordsIn = (language: string): Record<string, string> =>
	JSON.parse(
		readFileSync(
			new URL(
				`../../../public/locales/${language}/common.json`,
				import.meta.url,
			),
			"utf8",
		),
	).subscribeCalendar;
const languages = ["en", "nl", "de", "fr"].map(wordsIn);

const fallback = "failedRead";
const cases: [string, Record<string, string> | undefined][] = [
	["failedNoCalendar", { reason: "http_status", httpStatus: "404" }],
	["failedNoCalendar", { reason: "http_status", httpStatus: "403" }],
	["failedSiteFault", { reason: "http_status", httpStatus: "503" }],
	["failedSiteFault", { reason: "http_status", httpStatus: "429" }],
	[fallback, { reason: "http_status", httpStatus: "418" }],
	["failedNoConnection", { reason: "unreachable" }],
	["failedTimeout", { reason: "timeout" }],
	["failedNotACalendar", { reason: "not_a_calendar" }],
	["failedSeveral", { reason: "several_calendars" }],
	[fallback, { reason: "a_newer_reason" }],
	[fallback, undefined],
];

describe("why an address couldn't be read", () => {
	for (const [key, details] of cases)
		it(`says ${key} for ${JSON.stringify(details)}`, () => {
			const asked: string[][] = [];
			const t = ((...words: string[]) => asked.push(words)) as unknown;
			failureText(t as TFunction, {
				code: "subscription_unreachable",
				details,
			});
			assert.equal(asked.length, 1);
			assert.equal(asked[0][0], `subscribeCalendar.${key}`);
			assert.equal(asked[0][1], languages[0][key]);
			for (const words of languages) assert.ok(words[key]);
		});
});
