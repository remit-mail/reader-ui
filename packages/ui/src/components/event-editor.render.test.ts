import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { EventDraft } from "./calendar-types.js";
import { EventWhenField, withAllDay } from "./event-editor.js";

const draft: EventDraft = {
	title: "Coffee",
	date: "2026-06-12",
	startTime: "13:00",
	endDate: "2026-06-12",
	endTime: "14:00",
	allDay: false,
	calendarId: "c1",
	location: "",
	guests: [],
	notes: "",
	repeat: "",
};

const parse = (shown: EventDraft) =>
	document.createRange().createContextualFragment(
		renderToString(
			createElement(EventWhenField, {
				draft: shown,
				onChange: () => undefined,
			}),
		),
	);

const field = (dom: DocumentFragment, label: string) =>
	dom.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);

const alertText = (dom: DocumentFragment) =>
	dom.querySelector('[role="alert"]')?.textContent ?? "";

describe("EventWhenField", () => {
	it("drops the clock fields for an all-day entry", () => {
		assert.equal(field(parse({ ...draft, allDay: true }), "Start time"), null);
	});

	it("says so when the end is before the start", () => {
		const dom = parse({ ...draft, startTime: "23:00", endTime: "01:00" });
		assert.match(alertText(dom), /Ends before it starts/);
		assert.equal(
			field(dom, "Start time")?.getAttribute("aria-invalid"),
			"true",
		);
		assert.equal(field(dom, "End time")?.getAttribute("aria-invalid"), "true");
	});

	it("keeps what was typed rather than swapping the two fields", () => {
		const dom = parse({ ...draft, startTime: "23:00", endTime: "01:00" });
		assert.equal(field(dom, "Start time")?.value, "23:00");
		assert.equal(field(dom, "End time")?.value, "01:00");
	});

	it("accepts a night that ends on the next day", () => {
		const dom = parse({
			...draft,
			startTime: "23:00",
			endDate: "2026-06-13",
			endTime: "01:00",
		});
		assert.equal(alertText(dom), "");
		assert.equal(field(dom, "End date")?.value, "2026-06-13");
	});

	it("refuses an all-day entry whose last day is before its first", () => {
		const dom = parse({ ...draft, allDay: true, endDate: "2026-06-11" });
		assert.match(alertText(dom), /Ends before it starts/);
	});

	it("accepts a normal range", () => {
		const dom = parse(draft);
		assert.equal(alertText(dom), "");
	});

	it("has no range to reject once the entry is all day", () => {
		const dom = parse({
			...draft,
			startTime: "23:00",
			endTime: "01:00",
			allDay: true,
		});
		assert.equal(alertText(dom), "");
	});

	it("restores the overnight end when all day is ticked then unticked", () => {
		const overnight: EventDraft = {
			...draft,
			startTime: "22:00",
			endDate: "2026-06-13",
			endTime: "01:00",
		};

		const ticked = withAllDay(overnight, true);
		assert.equal(ticked.allDay, true);
		assert.equal(ticked.endDate, overnight.date);

		const unticked = withAllDay(ticked, false);
		assert.equal(unticked.allDay, false);
		assert.equal(unticked.endDate, overnight.endDate);
		assert.equal(unticked.startTime, overnight.startTime);
		assert.equal(unticked.endTime, overnight.endTime);

		const dom = parse(unticked);
		assert.equal(alertText(dom), "");
	});
});
