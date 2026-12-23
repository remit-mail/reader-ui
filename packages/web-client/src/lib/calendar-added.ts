/**
 * Whether this device last saw a calendar that someone added. A phone's toolbar
 * has another height with one than without, so it asks here until the calendars
 * have loaded. A storage failure means none was seen.
 */
export const CALENDAR_ADDED_KEY = "remit:calendar-added";

export function readCalendarAdded(): boolean {
	try {
		return localStorage.getItem(CALENDAR_ADDED_KEY) === "true";
	} catch {
		return false;
	}
}

export function writeCalendarAdded(added: boolean): void {
	try {
		localStorage.setItem(CALENDAR_ADDED_KEY, String(added));
	} catch {
		// Storage unavailable: the toolbar settles once the calendars load.
	}
}
