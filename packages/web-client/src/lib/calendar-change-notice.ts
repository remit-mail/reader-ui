import type { RemitImapOpenCalendarChange } from "@remit/api-http-client/types.gen.ts";
import { formatDatePreset } from "./format";

/** The event, its date and why the change to it was put back. */
export const calendarChangeNotice = ({
	summary,
	start,
	change: { kind, reason },
}: RemitImapOpenCalendarChange): { title: string; detail: string } => {
	// The date in the event's own zone, so an event of a whole day keeps its day.
	const date = formatDatePreset(`${start.slice(0, 10)}T00:00`, "short");
	return {
		title:
			kind === "Delete"
				? "Couldn't delete this event"
				: "Couldn't save this event",
		detail: `${summary || "(No title)"}, ${date}: ${reason}`,
	};
};

const SEEN_KEY = "remit:calendar-changes-seen";

/** The `changeId` of each notice that somebody closed on this device. */
export const readSeenChanges = (): string[] => {
	try {
		return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
	} catch {
		return [];
	}
};

export const writeSeenChanges = (changeIds: readonly string[]): void => {
	try {
		localStorage.setItem(SEEN_KEY, JSON.stringify(changeIds));
	} catch {
		// Without storage the app says it again after a reload.
	}
};
