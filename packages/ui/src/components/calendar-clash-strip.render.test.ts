import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { CalendarClashStrip } from "./calendar-clash-strip.js";
import type { CalendarClash, CalendarClashCheck } from "./calendar-types.js";

const dentist: CalendarClash = {
	id: "evt_dentist",
	label: "Dentist · 14:30 – 15:15 · Personal (reader@)",
};

const planning: CalendarClash = {
	id: "evt_planning",
	label: "Sprint planning · 14:00 – 15:00 · Work (work@)",
};

const render = (clashes: CalendarClashCheck) =>
	renderToString(createElement(CalendarClashStrip, { clashes }));

describe("CalendarClashStrip", () => {
	it("says the span is clear rather than rendering nothing", () => {
		const html = render([]);
		assert.match(html, /Nothing else is booked over it/);
	});

	it("doesn't call the span clear before it was checked, or when that failed", () => {
		assert.doesNotMatch(render("reading"), /Nothing else is booked/);
		assert.doesNotMatch(render("failed"), /Nothing else is booked/);
	});

	it("counts the collisions rather than leaving the tally to the eye", () => {
		assert.match(render([dentist]), /clashes with something/);
		assert.match(render([dentist, planning]), /clashes with 2 things/);
	});
});
