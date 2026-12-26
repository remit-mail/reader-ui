import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CalendarSlotPick } from "@remit/ui";
import {
	type DraftSession,
	escapeTarget,
	IDLE,
	draftSessionReducer as reduce,
	type SessionLayers,
} from "./draft-session.js";

const range = (startTime: string, endTime: string): CalendarSlotPick => ({
	date: "2026-11-04",
	endDate: "2026-11-04",
	startTime,
	endTime,
	allDay: false,
});
const none: SessionLayers = { eventPopup: false, sidebar: false, nav: false };
const morning = range("08:00", "09:45");
const afternoon = range("14:00", "15:00");

const opened = (): DraftSession =>
	reduce(IDLE, {
		type: "gesture",
		gesture: { type: "range", range: morning },
		layers: none,
	});

const typed = (): DraftSession => {
	const session = opened();
	if (session.mode !== "quick") throw new Error("not open");
	return reduce(
		reduce(session, {
			type: "change",
			draft: { ...session.draft, title: "Design review", location: "Room 3" },
		}),
		{ type: "typed" },
	);
};

describe("a dragged range", () => {
	it("opens quick-create on it", () => {
		const session = opened();
		assert.equal(session.mode, "quick");
		assert.deepEqual(session.mode === "quick" && session.draft.range, morning);
	});
});

describe("a new selection while quick-create is open", () => {
	it("moves the draft and keeps every typed field", () => {
		const moved = reduce(typed(), {
			type: "gesture",
			gesture: { type: "range", range: afternoon },
			layers: none,
		});
		assert.equal(moved.mode, "quick");
		if (moved.mode !== "quick") return;
		assert.deepEqual(moved.draft.range, afternoon);
		assert.equal(moved.draft.title, "Design review");
		assert.equal(moved.draft.location, "Room 3");
	});
});

describe("a press outside quick-create", () => {
	const click = (session: DraftSession): DraftSession =>
		reduce(session, {
			type: "gesture",
			gesture: { type: "click", range: afternoon },
			layers: none,
		});

	it("closes an untouched draft, and the click on the grid starts no range", () => {
		assert.deepEqual(reduce(opened(), { type: "outside" }), IDLE);
		assert.deepEqual(click(opened()), IDLE);
		assert.equal(click(IDLE).mode, "quick");
	});

	it("leaves a typed draft as it was", () => {
		const session = typed();
		assert.equal(reduce(session, { type: "outside" }), session);
		assert.equal(click(session), session);
	});

	it("leaves a typed draft that failed to save", () => {
		const failed = reduce(reduce(typed(), { type: "save" }), {
			type: "save-failed",
			problem: "The server didn't answer",
		});
		assert.equal(reduce(failed, { type: "outside" }), failed);
	});
});

describe("cancelling quick-create", () => {
	it("removes a typed draft, from its close button and on Esc", () => {
		assert.deepEqual(reduce(typed(), { type: "cancel" }), IDLE);
		assert.deepEqual(reduce(typed(), { type: "escape", layers: none }), IDLE);
	});
});

describe("saving", () => {
	it("keeps every field when the save fails", () => {
		const failed = reduce(reduce(typed(), { type: "save" }), {
			type: "save-failed",
			problem: "The server didn't answer",
		});
		assert.equal(failed.mode, "quick");
		if (failed.mode !== "quick") return;
		assert.equal(failed.draft.title, "Design review");
		assert.equal(failed.problem, "The server didn't answer");
	});

	it("closes the popup when a retry lands", () => {
		const failed = reduce(reduce(typed(), { type: "save" }), {
			type: "save-failed",
			problem: "x",
		});
		const retried = reduce(reduce(failed, { type: "save" }), { type: "saved" });
		assert.deepEqual(retried, IDLE);
	});
});

describe("the advanced sidebar", () => {
	const expanded = (): DraftSession => reduce(typed(), { type: "expand" });
	const withSidebar: SessionLayers = { ...none, sidebar: true };

	it("carries the typed draft over", () => {
		const session = expanded();
		assert.equal(session.mode, "sidebar");
		assert.equal(
			session.mode === "sidebar" && session.draft.title,
			"Design review",
		);
	});

	it("ignores a click on the grid and outside it", () => {
		const session = expanded();
		const clicked = reduce(session, {
			type: "gesture",
			gesture: { type: "click", range: afternoon },
			layers: withSidebar,
		});
		assert.deepEqual(clicked, session);
		assert.deepEqual(reduce(session, { type: "outside" }), session);
	});

	it("moves its draft on a new drag", () => {
		const moved = reduce(expanded(), {
			type: "gesture",
			gesture: { type: "range", range: afternoon },
			layers: withSidebar,
		});
		assert.deepEqual(moved.mode === "sidebar" && moved.draft.range, afternoon);
	});
});

describe("Esc", () => {
	it("closes only the top layer, in order", () => {
		const all: SessionLayers = { eventPopup: true, sidebar: true, nav: true };
		assert.equal(escapeTarget(opened(), all), "popup");
		const afterPopup = reduce(opened(), { type: "escape", layers: all });
		assert.deepEqual(afterPopup, IDLE);
		assert.equal(escapeTarget(IDLE, all), "event-popup");
		assert.equal(escapeTarget(IDLE, { ...all, eventPopup: false }), "sidebar");
		assert.equal(escapeTarget(IDLE, { ...none, nav: true }), "nav");
		assert.equal(escapeTarget(IDLE, none), null);
	});
});

describe("the id of a new event", () => {
	const idOf = (session: DraftSession): string => {
		if (session.mode === "idle") throw new Error("not open");
		return session.draft.eventId;
	};

	it("is 32 hex digits, also where crypto.randomUUID is missing", (t) => {
		const { randomUUID } = crypto;
		t.after(() => Object.assign(crypto, { randomUUID }));
		Object.assign(crypto, { randomUUID: undefined });
		assert.match(idOf(opened()), /^[0-9a-f]{32}$/);
	});

	it("stays through a failed save, edits, moves and the full form", () => {
		const move = (session: DraftSession, sidebar: boolean): DraftSession =>
			reduce(session, {
				type: "gesture",
				gesture: { type: "range", range: afternoon },
				layers: { ...none, sidebar },
			});
		const edit = (session: DraftSession): DraftSession =>
			reduce(session, {
				type: "change",
				draft: {
					range: morning,
					title: "Planning",
					location: "",
					calendarId: "",
					guests: [],
				},
			});
		const start = opened();
		const failed = reduce(reduce(start, { type: "save" }), {
			type: "save-failed",
			problem: "x",
		});
		const expanded = reduce(move(edit(failed), false), { type: "expand" });
		const end = reduce(move(edit(expanded), true), {
			type: "sidebar-range",
			range: morning,
		});
		assert.equal(end.mode, "sidebar");
		assert.equal(idOf(end), idOf(start));
	});

	it("is another one for the next new event", () => {
		const first = opened();
		const saved = reduce(reduce(first, { type: "save" }), { type: "saved" });
		assert.deepEqual(saved, IDLE);
		assert.notEqual(idOf(opened()), idOf(first));
		assert.notEqual(
			idOf(reduce(first, { type: "new-event", range: morning })),
			idOf(first),
		);
	});
});
