/**
 * A suggestion the server read out of a message, as the calendar kit draws it.
 *
 * The API carries projections of the invitation and nothing about who is
 * looking at it, so what the reader is asked — whether the card still wants an
 * answer, what the span runs into, which half-hours are open — is decided here,
 * in one place, rather than in each surface that shows a card.
 */
import type {
	RemitImapCalendarFreeBusySpan,
	RemitImapCalendarSuggestionResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type CalendarClash,
	type CalendarEventData,
	type CalendarInvite,
	type CalendarInviteState,
	type CalendarSlotPick,
	daysFrom,
	type EventSuggestion,
	formatMinute,
	freeStretchesFromSpans,
	lastDayOf,
	mergeBusySpans,
	type RsvpState,
	type ZoneCertainty,
} from "@remit/ui";
import {
	addDays,
	busySpansByDate,
	type CalendarWindow,
	calendarWindowOfDays,
	deviceTimeZone,
	isoOnClock,
	startOfDay,
} from "../hooks/calendar";
import {
	type CalendarSpan,
	formatClock,
	formatDayLabel,
	formatEventWhen,
	formatInstantClock,
} from "./calendar-format";
import { isoDate } from "./calendar-route";

export type CalendarSuggestion = RemitImapCalendarSuggestionResponse;

/** Half an hour is what an offer of another time is worth. */
export const OFFER_MINUTES = 30;

/** More than a handful of offers is a timetable, not a reply. */
const OFFER_LIMIT = 6;

const ZONES: Record<CalendarSuggestion["zoneCertainty"], ZoneCertainty> = {
	Local: "local",
	Explicit: "explicit",
	Ambiguous: "ambiguous",
};

const AMBIGUOUS_ZONE =
	"The invitation's time zone could not be resolved. Add opens the editor so you can set the time.";

const AMBIGUOUS_CANCELLATION =
	"The invitation's time zone could not be resolved.";

/** Where the card stands, or nothing when there is no card left to draw. */
export interface InviteStanding {
	state: CalendarInviteState;
	rsvp: RsvpState;
}

/**
 * What a suggestion's state means for its card.
 *
 * A dismissed card was waved away without an answer, and stays so it can be
 * taken back. A cancellation asks for an answer only while it is pending: once
 * taken or kept, the event it named is settled and there is nothing left to
 * say beside the message.
 */
export function inviteStanding(
	suggestion: CalendarSuggestion,
): InviteStanding | undefined {
	if (suggestion.method === "Cancel")
		return suggestion.state === "Pending"
			? { state: "cancelled", rsvp: "noReply" }
			: undefined;
	if (suggestion.state === "Dismissed")
		return { state: "dismissed", rsvp: "noReply" };
	if (suggestion.state === "Superseded")
		return { state: "superseded", rsvp: "noReply" };
	if (suggestion.state === "Accepted")
		return { state: "answered", rsvp: "accepted" };
	if (suggestion.state === "Declined")
		return { state: "answered", rsvp: "declined" };
	if (suggestion.state === "Tentative")
		return { state: "answered", rsvp: "tentative" };
	return { state: "pending", rsvp: "noReply" };
}

export const isFromInvitation = (suggestion: CalendarSuggestion): boolean =>
	suggestion.source !== "TextHeuristic";

const spanOf = (suggestion: CalendarSuggestion): CalendarSpan => ({
	start: suggestion.dtStart,
	end: suggestion.dtEnd,
	allDay: suggestion.allDay,
});

/** The day a suggestion lands on, on the clock this device reads. */
export function suggestionDate(suggestion: CalendarSuggestion): string {
	if (suggestion.allDay) return suggestion.dtStart.slice(0, 10);
	return isoDate(new Date(suggestion.dtStart));
}

/** The last day it runs on. An end at midnight belongs to the day before. */
function suggestionLastDate(suggestion: CalendarSuggestion): string {
	if (suggestion.allDay) return lastDayOf(spanOf(suggestion));
	const first = suggestionDate(suggestion);
	const last = isoDate(new Date(Date.parse(suggestion.dtEnd) - 1));
	return last > first ? last : first;
}

/** The server answers about 366 days at most. */
const WINDOW_DAYS = 365;

/** A mail can say it ends in the year 9999, and must not cost a request a year. */
const MOST_WINDOWS = 10;

/**
 * Every day a suggestion runs on, whole, in windows the server answers. One that
 * takes too many is asked about at once, which the server refuses.
 */
export function suggestionWindows(
	suggestion: CalendarSuggestion,
): CalendarWindow[] {
	const first = suggestionDate(suggestion);
	const days = daysFrom(first, suggestionLastDate(suggestion)) + 1;
	const count = Math.ceil(days / WINDOW_DAYS);
	if (count > MOST_WINDOWS) return [calendarWindowOfDays(first, days)];
	return Array.from({ length: count }, (_, index) => {
		const before = index * WINDOW_DAYS;
		return calendarWindowOfDays(
			addDays(first, before),
			Math.min(WINDOW_DAYS, days - before),
		);
	});
}

export const suggestionTitle = (suggestion: CalendarSuggestion): string =>
	suggestion.summary === "" ? "Untitled event" : suggestion.summary;

export const suggestionWhen = (suggestion: CalendarSuggestion): string =>
	formatEventWhen(spanOf(suggestion));

export interface InviteContext {
	threadId: string;
	threadSubject: string;
	/** Who the mail came from, for an invitation that names no organiser. */
	senderName: string;
	calendarId: string;
}

function proposedEvent(
	suggestion: CalendarSuggestion,
	context: InviteContext,
): CalendarEventData {
	return {
		id: suggestion.suggestionId,
		calendarId: context.calendarId,
		title: suggestionTitle(suggestion),
		start: suggestion.dtStart,
		end: suggestion.dtEnd,
		allDay: suggestion.allDay,
		location: suggestion.location,
		notes: "",
		attendees: [],
		myRsvp: "noReply",
		threadId: context.threadId,
		threadSubject: context.threadSubject,
		timeZone: "",
		zoneCertainty: ZONES[suggestion.zoneCertainty],
		recurrenceRule: "",
		seriesId: "",
		seriesException: false,
		status: "confirmed",
	};
}

export function toCalendarInvite(
	suggestion: CalendarSuggestion,
	state: CalendarInviteState,
	context: InviteContext,
): CalendarInvite {
	const organizer =
		suggestion.organizer === "" ? context.senderName : suggestion.organizer;
	return {
		id: suggestion.suggestionId,
		threadId: context.threadId,
		proposed: proposedEvent(suggestion, context),
		organizerName: organizer === "" ? "The sender" : organizer,
		organizerEmail: suggestion.organizer,
		method: "ics",
		evidence: "",
		state,
		sequence: suggestion.sequence,
	};
}

function ambiguityOf(suggestion: CalendarSuggestion): string {
	if (suggestion.zoneCertainty !== "Ambiguous") return "";
	return suggestion.method === "Cancel"
		? AMBIGUOUS_CANCELLATION
		: AMBIGUOUS_ZONE;
}

export function toEventSuggestion(
	suggestion: CalendarSuggestion,
	context: Omit<InviteContext, "senderName"> & { sender: string },
): EventSuggestion {
	return {
		id: suggestion.suggestionId,
		title: suggestionTitle(suggestion),
		start: suggestion.dtStart,
		end: suggestion.dtEnd,
		allDay: suggestion.allDay,
		location: suggestion.location,
		threadId: context.threadId,
		threadSubject: context.threadSubject,
		sender: context.sender,
		senderAddress: suggestion.organizer,
		confidence: isFromInvitation(suggestion) ? 1 : 0.6,
		ambiguity: ambiguityOf(suggestion),
		suggestedCalendarId: context.calendarId,
		timeZone: "",
		zoneCertainty: ZONES[suggestion.zoneCertainty],
	};
}

const overlaps = (
	span: { start: string; end: string },
	busy: RemitImapCalendarFreeBusySpan,
): boolean =>
	Date.parse(busy.start) < Date.parse(span.end) &&
	Date.parse(busy.end) > Date.parse(span.start);

/** The hours of busy time, or "all day" from midnight to midnight. */
function busyWhen(
	entry: RemitImapCalendarFreeBusySpan,
	withDay: boolean,
): string {
	const start = isoOnClock(entry.start, deviceTimeZone());
	const end = isoOnClock(entry.end, deviceTimeZone());
	const allDay = [start, end].every((iso) => iso.includes("T00:00"));
	if (withDay) return formatEventWhen({ start, end, allDay });
	return allDay
		? "all day"
		: `${formatInstantClock(start)} – ${formatInstantClock(end)}`;
}

/**
 * What is already booked over a suggestion. Busy time is merged across every
 * calendar on the server and carries no titles, so a clash names the hours it
 * takes rather than the meeting in them, with their day when it runs over several.
 * One stretch that two windows cut in half is joined again.
 */
export function clashesOver(
	suggestion: CalendarSuggestion,
	busy: readonly RemitImapCalendarFreeBusySpan[],
): CalendarClash[] {
	const first = suggestionDate(suggestion);
	const last = suggestionLastDate(suggestion);
	const span = suggestion.allDay
		? { start: startOfDay(first), end: startOfDay(addDays(last, 1)) }
		: spanOf(suggestion);
	return mergeBusySpans(
		busy.map(({ start, end }) => ({
			from: Date.parse(start),
			to: Date.parse(end),
		})),
	)
		.map(({ from, to }) => ({
			start: new Date(from).toISOString(),
			end: new Date(to).toISOString(),
		}))
		.filter((entry) => overlaps(span, entry))
		.map((entry) => ({
			id: `${entry.start}/${entry.end}`,
			label: `Busy ${busyWhen(entry, first !== last)}`,
		}));
}

const minuteOfClock = (clock: string): number => {
	const [hours, minutes] = clock.split(":").map(Number);
	return hours * 60 + minutes;
};

/**
 * Half-hours still open on a day, cut out of the busy time the server merged. One
 * that was picked stays as long as it is free, whatever changed around it.
 */
export function slotOffersOn(
	date: string,
	busy: readonly RemitImapCalendarFreeBusySpan[],
	picked: readonly string[] = [],
): CalendarSlotPick[] {
	const spans = busySpansByDate([date], busy).get(date) ?? [];
	const stretches = freeStretchesFromSpans(date, spans, OFFER_MINUTES);
	const kept = picked
		.map(minuteOfClock)
		.filter((minute) =>
			stretches.some(
				({ startMinute, endMinute }) =>
					startMinute <= minute && minute + OFFER_MINUTES <= endMinute,
			),
		);
	const others: number[] = [];
	for (const { startMinute, endMinute } of stretches)
		for (
			let minute = startMinute;
			minute + OFFER_MINUTES <= endMinute;
			minute += OFFER_MINUTES
		)
			if (kept.every((other) => Math.abs(other - minute) >= OFFER_MINUTES))
				others.push(minute);
	return [...kept, ...others]
		.slice(0, OFFER_LIMIT)
		.sort((a, b) => a - b)
		.map((minute) => ({
			date,
			endDate: date,
			startTime: formatMinute(minute),
			endTime: formatMinute(minute + OFFER_MINUTES),
			allDay: false,
		}));
}

/** The picked half-hours as a line a reply can carry. */
export function slotsAsText(
	date: string,
	slots: readonly CalendarSlotPick[],
	picked: readonly string[],
): string {
	const times = slots
		.filter((slot) => picked.includes(slot.startTime))
		.map(
			(slot) => `${formatClock(slot.startTime)} – ${formatClock(slot.endTime)}`,
		);
	return `${formatDayLabel(date)}: ${times.join(", ")}`;
}
