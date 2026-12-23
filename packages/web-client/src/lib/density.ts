/**
 * How much the mail list and the calendar show at once, on this device.
 *
 * A phone on a train and a monitor on a desk want different amounts of the
 * same list or week, and the answer belongs to the screen: it is not a fact
 * about the view, so it is in no tier of the address, and a link shared from
 * one device must not resize the rows on another. A storage failure falls back
 * to the default rather than crashing.
 */
import type { Density } from "@remit/ui";

/** Set by Settings, Appearance and by the `d` key in the list. */
export const LIST_DENSITY_KEY = "remit:list-density";
export const CALENDAR_DENSITY_KEY = "remit:calendar-density";

export function readDensity(key: string): Density {
	try {
		return localStorage.getItem(key) === "compact" ? "compact" : "comfortable";
	} catch {
		return "comfortable";
	}
}

export function writeDensity(key: string, density: Density): void {
	try {
		localStorage.setItem(key, density);
	} catch {
		// Storage unavailable: the choice lasts until the page is left.
	}
}
