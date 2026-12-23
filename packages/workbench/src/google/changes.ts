import type { CalendarEventData } from "@remit/ui";
import { at, CHOIR, hoursOf, LUNCH, SWIMMING } from "./family";

/** A change that a person made here and that Google doesn't have yet. */
export interface Change {
	/** As the calendar shows it: how Google has it, when Google has it. */
	event: CalendarEventData;
	/** `waiting` goes out by itself. The others need an answer. */
	state: "waiting" | "two versions" | "refused" | "not reached";
	/** The app's own words for what happened. */
	title: string;
	/** Why. The server writes this one. */
	reason: string;
	/** What the event becomes with the person's version. */
	wanted?: Partial<CalendarEventData>;
	/** The person's version, only what differs. */
	mine?: string[];
	/** Google's version, only what differs. */
	google?: string[];
	/** Keeps the person's version. A refused change can't be kept. */
	keep?: string;
	/** Lets it go. */
	drop: string;
	/** What an answer takes off the calendar. */
	gone?: "keep" | "drop";
}

const twoVersions = {
	state: "two versions",
	title: "There are two versions",
	keep: "Keep mine",
	drop: "Keep Google's",
} as const;

const NO_ANSWER = "Google didn't answer.";

const moved = at(10, "11:00", "12:00", "West pool");

export const waiting: Change = {
	event: { ...SWIMMING, ...moved },
	state: "waiting",
	title: "Not at Google yet",
	reason: "Remit is sending your change.",
	drop: "",
};

const movedAtGoogle = {
	...SWIMMING,
	...at(10, "09:30", "10:30", "West pool"),
};

export const bothChanged: Change = {
	...twoVersions,
	event: movedAtGoogle,
	reason: "This event also changed at Google.",
	wanted: moved,
	mine: [hoursOf(moved)],
	google: [hoursOf(movedAtGoogle)],
};

const laterLunch = at(10, "13:00", "14:00", LUNCH.location);

export const cantTell: Change = {
	...twoVersions,
	event: LUNCH,
	reason:
		"Google's answer got lost, so Remit can't tell if your change arrived. If you keep yours, they may get a second mail.",
	wanted: laterLunch,
	mine: [hoursOf(laterLunch)],
	google: [hoursOf(LUNCH)],
};

const laterChoir = at(10, "15:00", "16:00", CHOIR.location);

export const repeating: Change = {
	...twoVersions,
	event: CHOIR,
	reason: "This event also changed at Google. This is about every date.",
	wanted: laterChoir,
	mine: [hoursOf(laterChoir)],
	google: [hoursOf(CHOIR)],
};

export const titleAndNotes: Change = {
	...twoVersions,
	event: { ...LUNCH, title: "Late lunch with Yara" },
	reason: "This event also changed at Google.",
	wanted: { title: "Birthday lunch with Yara" },
	mine: ["Birthday lunch with Yara", "Bring the card and the flowers."],
	google: ["Late lunch with Yara", "The table is by the window."],
};

export const deletedAtGoogle: Change = {
	event: { ...SWIMMING, ...moved },
	state: "two versions",
	title: "This event was deleted at Google",
	reason: "You had changed it here.",
	keep: "Keep it",
	drop: "Delete it here too",
	gone: "drop",
};

export const deletedHere: Change = {
	event: movedAtGoogle,
	state: "two versions",
	title: "You deleted this event, but it changed at Google",
	reason: "You see Google's version here.",
	keep: "Delete it",
	drop: "Keep it",
	gone: "keep",
};

export const refused: Change = {
	event: SWIMMING,
	state: "refused",
	title: "Google didn't accept your change",
	reason: 'You can still look at the calendar "Family", but not change it.',
	mine: [hoursOf(moved)],
	drop: "Drop my change",
};

export const notReached: Change = {
	event: SWIMMING,
	state: "not reached",
	title: "Your change didn't reach Google",
	reason: NO_ANSWER,
	wanted: moved,
	mine: [hoursOf(moved)],
	keep: "Send again",
	drop: "Drop my change",
};

export const newNotReached: Change = {
	event: SWIMMING,
	state: "not reached",
	title: "This event didn't reach Google",
	reason: `${NO_ANSWER} Only you can see it.`,
	keep: "Send again",
	drop: "Delete it",
	gone: "drop",
};

export const deleteNotReached: Change = {
	event: SWIMMING,
	state: "not reached",
	title: "This event is still at Google",
	reason: "Google didn't answer when you deleted it.",
	keep: "Delete it",
	drop: "Keep it",
	gone: "keep",
};

export const needsAnswer = ({ state }: Change): boolean => state !== "waiting";
