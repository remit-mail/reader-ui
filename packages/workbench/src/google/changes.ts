import type { CalendarEventData } from "@remit/ui";
import { at, CHOIR, LUNCH, SWIMMING, type Version } from "./family";

/** A change that a person made here and that Google doesn't have yet. */
export interface Change {
	/** As the calendar shows it: how Google has it, when Google has it. */
	event: CalendarEventData;
	/** `waiting` goes out by itself. The others need an answer. */
	state: "waiting" | "two versions" | "refused" | "not reached";
	/** What happened. */
	title: string;
	/** Why, and what to know before the answer. */
	says?: string;
	/** The person's own version. A repeating event and a delete have none. */
	mine?: Version;
	/** Keeps the person's version. */
	keep: string;
	/** Lets it go. */
	drop: string;
	/** What an answer takes off the calendar. */
	gone?: "keep" | "drop";
}

const twoVersions = {
	state: "two versions",
	keep: "Keep mine",
	drop: "Keep Google's",
} as const;

const again = { keep: "Send again", drop: "Drop my change" };

const moved = at(10, "11:00", "12:00", "West pool");

export const waiting: Change = {
	event: { ...SWIMMING, ...moved },
	state: "waiting",
	title: "Not at Google yet",
	says: "Remit is sending your change.",
	mine: moved,
	...again,
};

export const waitingForSignIn: Change = {
	...waiting,
	says: "Your change goes to Google after you sign in again.",
};

export const bothChanged: Change = {
	event: { ...SWIMMING, ...at(10, "10:00", "11:00", "East pool") },
	...twoVersions,
	title: "This event also changed at Google",
	says: "Which one do you want?",
	mine: moved,
};

export const cantTell: Change = {
	event: { ...LUNCH, ...at(10, "12:00", "13:00", "The Corner Café") },
	...twoVersions,
	title: "Remit can't tell if your change reached Google",
	says: "Which one do you want? If you keep yours, Yara may get a second mail about it.",
	mine: at(10, "13:00", "14:00", "The Corner Café"),
};

export const deletedAtGoogle: Change = {
	event: { ...SWIMMING, ...moved },
	...twoVersions,
	title: "This event was deleted at Google",
	says: "You had changed it here. Do you still want it?",
	keep: "Keep it",
	drop: "Delete it here too",
	gone: "drop",
};

export const deletedHere: Change = {
	event: { ...SWIMMING, ...at(10, "10:00", "11:00", "East pool") },
	...twoVersions,
	title: "You deleted this event, but it changed at Google",
	says: "This is how it is now. Do you still want to delete it?",
	keep: "Delete it",
	drop: "Keep it",
	gone: "keep",
};

/** The server gives the person's version of a single event only. */
export const repeating: Change = {
	event: CHOIR,
	...twoVersions,
	title: "This event also changed at Google",
	says: "You see Google's version here. Which one do you want?",
};

export const refused: Change = {
	event: SWIMMING,
	state: "refused",
	title: "Google didn't accept your change",
	says: "You can still look at the Family calendar, but not change it.",
	mine: moved,
	...again,
};

export const notReached: Change = {
	event: SWIMMING,
	state: "not reached",
	title: "Your change didn't reach Google",
	says: "Google didn't answer.",
	mine: moved,
	...again,
};

export const newNotReached: Change = {
	event: SWIMMING,
	state: "not reached",
	title: "This event didn't reach Google",
	says: "Google didn't answer. Only you can see it, here in Remit.",
	keep: "Send again",
	drop: "Delete it",
	gone: "drop",
};

const SHORT: Record<Change["state"], string> = {
	waiting: "Not at Google yet",
	"two versions": "There are two versions",
	refused: "Google didn't accept it",
	"not reached": "It didn't reach Google",
};

export const shortly = ({ state }: Change): string => SHORT[state];

export const needsAnswer = ({ state }: Change): boolean => state !== "waiting";
