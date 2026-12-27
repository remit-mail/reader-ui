/**
 * What a suggestion's state asks of its card, and what the day it lands on
 * already holds (#1277).
 *
 * The card is drawn off these answers alone, so a state mapped wrong is a card
 * that asks for an answer the server will refuse — a button that can only fail.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isoAt, startOfDay } from "../hooks/calendar";
import {
	type CalendarSuggestion,
	clashesOver,
	inviteStanding,
	slotOffersOn,
	suggestionWindows,
	toCalendarInvite,
	toEventSuggestion,
} from "./calendar-suggestion";

const suggestion = (
	over: Partial<CalendarSuggestion> = {},
): CalendarSuggestion => ({
	suggestionId: "sug-1",
	accountConfigId: "cfg-1",
	messageId: "msg-1",
	bodyPartId: "part-1",
	icalUid: "uid-1",
	sequence: 0,
	method: "Request",
	source: "IcalendarPart",
	state: "Pending",
	summary: "Quarterly review",
	dtStart: "2026-09-01T08:00:00+00:00",
	dtEnd: "2026-09-01T09:00:00+00:00",
	endsAtUtc: "2026-09-01T09:00:00Z",
	allDay: false,
	location: "",
	organizer: "organizer@example.test",
	zoneCertainty: "Explicit",
	acceptedCalendarObjectId: "",
	supersededByMessageId: "",
	supersededByThreadId: "",
	createdAt: 0,
	updatedAt: 0,
	answerOvertakenBy: "None",
	...over,
});

const context = {
	threadId: "thr-1",
	threadSubject: "Quarterly review",
	senderName: "Organizer",
	calendarId: "cal-1",
};

describe("inviteStanding", () => {
	it("asks for an answer only while the suggestion is pending", () => {
		assert.deepEqual(inviteStanding(suggestion()), {
			state: "pending",
			rsvp: "noReply",
		});
		assert.deepEqual(inviteStanding(suggestion({ state: "Accepted" })), {
			state: "answered",
			rsvp: "accepted",
		});
		assert.deepEqual(inviteStanding(suggestion({ state: "Declined" })), {
			state: "answered",
			rsvp: "declined",
		});
		assert.deepEqual(inviteStanding(suggestion({ state: "Superseded" })), {
			state: "superseded",
			rsvp: "noReply",
		});
	});

	it("keeps a card the reader waved away, so it can be taken back", () => {
		assert.deepEqual(inviteStanding(suggestion({ state: "Dismissed" })), {
			state: "dismissed",
			rsvp: "noReply",
		});
		assert.equal(
			inviteStanding(suggestion({ method: "Cancel", state: "Dismissed" })),
			undefined,
		);
	});

	it("asks about a cancellation only until it is taken or kept", () => {
		assert.deepEqual(inviteStanding(suggestion({ method: "Cancel" })), {
			state: "cancelled",
			rsvp: "noReply",
		});
		assert.equal(
			inviteStanding(suggestion({ method: "Cancel", state: "Accepted" })),
			undefined,
		);
	});
});

describe("toCalendarInvite", () => {
	it("names the organiser, and the sender when the invitation names none", () => {
		assert.equal(
			toCalendarInvite(suggestion(), "pending", context).organizerName,
			"organizer@example.test",
		);
		assert.equal(
			toCalendarInvite(suggestion({ organizer: "" }), "pending", context)
				.organizerName,
			"Organizer",
		);
	});

	it("gives an untitled event a title rather than a blank heading", () => {
		const invite = toCalendarInvite(
			suggestion({ summary: "" }),
			"pending",
			context,
		);
		assert.equal(invite.proposed.title, "Untitled event");
	});
});

describe("toEventSuggestion", () => {
	it("says so when the zone the time was read on could not be resolved", () => {
		const reading = toEventSuggestion(
			suggestion({ zoneCertainty: "Ambiguous", source: "TextHeuristic" }),
			{ ...context, sender: "Organizer" },
		);
		assert.match(reading.ambiguity, /Add opens the editor/);
		assert.equal(reading.zoneCertainty, "ambiguous");
		assert.ok(reading.confidence < 1);
	});

	it("promises no editor for a cancellation, which Add applies as it is", () => {
		const reading = toEventSuggestion(
			suggestion({ zoneCertainty: "Ambiguous", method: "Cancel" }),
			{ ...context, sender: "Organizer" },
		);
		assert.match(reading.ambiguity, /could not be resolved/);
		assert.doesNotMatch(reading.ambiguity, /editor/);
	});
});

describe("clashesOver", () => {
	it("names every busy stretch the span runs into and nothing beside it", () => {
		const clashes = clashesOver(suggestion(), [
			{
				start: "2026-09-01T07:00:00+00:00",
				end: "2026-09-01T08:00:00+00:00",
			},
			{
				start: "2026-09-01T08:30:00+00:00",
				end: "2026-09-01T09:30:00+00:00",
			},
			{
				start: "2026-09-01T09:00:00+00:00",
				end: "2026-09-01T10:00:00+00:00",
			},
		]);
		assert.equal(clashes.length, 1);
		assert.match(clashes[0].label, /^Busy /);
	});

	const wholeSecond = {
		start: startOfDay("2026-09-02"),
		end: startOfDay("2026-09-03"),
	};

	it("says all day for a day that is booked from midnight to midnight", () => {
		const [clash] = clashesOver(
			suggestion({
				dtStart: isoAt("2026-09-02", "10:00"),
				dtEnd: isoAt("2026-09-02", "11:00"),
			}),
			[wholeSecond],
		);
		assert.equal(clash.label, "Busy all day");
	});

	it("names the day beside an invitation over several", () => {
		const labels = clashesOver(
			suggestion({
				allDay: true,
				dtStart: "2026-09-01T00:00:00+00:00",
				dtEnd: "2026-09-04T00:00:00+00:00",
			}),
			[
				wholeSecond,
				{
					start: isoAt("2026-09-03", "23:00"),
					end: isoAt("2026-09-03", "23:30"),
				},
				{
					start: isoAt("2026-09-04", "00:30"),
					end: isoAt("2026-09-04", "01:00"),
				},
			],
		).map(({ label }) => label);
		assert.equal(labels.length, 2);
		assert.match(labels[0], /\b2\b.*, all day$/);
		assert.match(labels[1], /\b3\b.*, 23:00 – 23:30$/);
	});

	it("counts one event that two windows cut in half once", () => {
		const labels = clashesOver(
			suggestion({
				allDay: true,
				dtStart: "2026-09-01T00:00:00+00:00",
				dtEnd: "2028-09-01T00:00:00+00:00",
			}),
			[
				{ start: startOfDay("2027-08-30"), end: startOfDay("2027-09-01") },
				{ start: startOfDay("2027-09-01"), end: startOfDay("2027-09-03") },
			],
		).map(({ label }) => label);
		assert.equal(labels.length, 1);
		assert.match(labels[0], /\b30\b.* – .*\b2\b.*, all day$/);
	});
});

describe("suggestionWindows", () => {
	const over = (dtStart: string, dtEnd: string) =>
		suggestionWindows(suggestion({ allDay: true, dtStart, dtEnd }));

	it("cuts more than a year into windows the server answers, without a gap", () => {
		const windows = over(
			"2026-09-01T00:00:00+00:00",
			"2028-10-01T00:00:00+00:00",
		);
		assert.equal(windows.length, 3);
		assert.equal(windows[0].from, startOfDay("2026-09-01"));
		assert.equal(windows[2].to, startOfDay("2028-10-01"));
		for (const [index, { from, to }] of windows.entries()) {
			assert.ok(Date.parse(to) - Date.parse(from) <= 366 * 86_400_000);
			if (index > 0) assert.equal(from, windows[index - 1].to);
		}
	});

	it("doesn't send a request a year for an end in the year 9999", () => {
		const windows = over(
			"2026-09-01T00:00:00+00:00",
			"9999-12-31T00:00:00+00:00",
		);
		assert.equal(windows.length, 1);
	});
});

describe("slotOffersOn", () => {
	it("offers half-hours out of the free time only", () => {
		const date = "2026-09-01";
		const offers = slotOffersOn(date, []);
		assert.ok(offers.length > 0);
		assert.ok(offers.length <= 6);
		for (const offer of offers) {
			assert.equal(offer.date, date);
			const [h1, m1] = offer.startTime.split(":").map(Number);
			const [h2, m2] = offer.endTime.split(":").map(Number);
			assert.equal(h2 * 60 + m2 - (h1 * 60 + m1), 30);
		}
	});

	it("offers nothing on a day booked from end to end", () => {
		const offers = slotOffersOn("2026-09-01", [
			{
				start: new Date("2026-08-31T12:00:00").toISOString(),
				end: new Date("2026-09-02T12:00:00").toISOString(),
			},
		]);
		assert.deepEqual(offers, []);
	});

	it("keeps a picked half-hour while it is free, whatever changed around it", () => {
		const early = [
			{
				start: new Date("2026-09-01T07:00:00").toISOString(),
				end: new Date("2026-09-01T08:15:00").toISOString(),
			},
		];
		const starts = (picked: string[]) =>
			slotOffersOn("2026-09-01", early, picked).map((slot) => slot.startTime);
		assert.deepEqual(starts(["08:00", "09:00", "15:00"]), [
			"08:15",
			"09:00",
			"09:45",
			"10:15",
			"10:45",
			"15:00",
		]);
	});
});
