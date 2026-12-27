import type { RemitImapOpenCalendarChange } from "@remit/api-http-client/types.gen.ts";
import { WORK_CALENDAR } from "./calendar-story-fixtures";

/** Moved here, and Google hasn't answered yet. */
export const onItsWay: RemitImapOpenCalendarChange = {
	calendarObjectId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
	calendarId: WORK_CALENDAR,
	summary: "Roadmap review",
	start: "2026-06-10T10:00:00+02:00",
	change: {
		changeId: "change-roadmap",
		recurrenceId: "",
		kind: "Put",
		state: "Pending",
		atProvider: true,
		reason: "",
	},
};

/** The same change, once it was put back. */
export const putBack: RemitImapOpenCalendarChange = {
	...onItsWay,
	change: {
		...onItsWay.change,
		state: "Refused",
		reason: "Google didn't answer.",
	},
};

/** One date of a series that somebody deleted here. */
export const deletePutBack: RemitImapOpenCalendarChange = {
	...onItsWay,
	calendarObjectId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
	summary: "Standup",
	start: "2026-06-11T09:15:00+02:00",
	change: {
		...onItsWay.change,
		changeId: "change-standup",
		recurrenceId: "2026-06-11T07:15:00Z",
		kind: "Delete",
		state: "Conflict",
		reason: "This event also changed at Google. This is about this date only.",
	},
};
