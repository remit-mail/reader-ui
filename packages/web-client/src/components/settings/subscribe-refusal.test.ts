/** Which words a refused calendar address gets, in every language the app has. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import i18next from "i18next";
import { failureText } from "./CalendarSubscribeForm";

const bundleOf = (language: string) =>
	JSON.parse(
		readFileSync(
			new URL(
				`../../../public/locales/${language}/common.json`,
				import.meta.url,
			),
			"utf8",
		),
	);
const languages = ["en", "nl", "de", "fr"];
const i18n = i18next.createInstance();
i18n.init({
	resources: Object.fromEntries(
		languages.map((language) => [language, { common: bundleOf(language) }]),
	),
});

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
			for (const language of languages)
				assert.equal(
					failureText(i18n.getFixedT(language, "common"), {
						code: "subscription_unreachable",
						details,
					}),
					bundleOf(language).subscribeCalendar[key],
				);
		});
});
