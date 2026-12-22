import type { Locale } from "date-fns";
import { enUS } from "date-fns/locale";

type Width = "narrow" | "short" | "abbreviated" | "wide" | undefined;

const intlWidth = (width: Width) =>
	width === "wide" ? "long" : width === "abbreviated" ? "short" : "narrow";

const name = (instant: Date, options: Intl.DateTimeFormatOptions): string =>
	new Intl.DateTimeFormat(undefined, { ...options, timeZone: "UTC" }).format(
		instant,
	);

/** Month and day names in the browser's own language. */
export const calendarLocale: Locale = {
	...enUS,
	localize: {
		...enUS.localize,
		month: (month, options) =>
			name(new Date(Date.UTC(2026, month, 1)), {
				month: intlWidth(options?.width as Width),
			}),
		// 4 January 2026 is a Sunday, date-fns' day 0.
		day: (day, options) =>
			name(new Date(Date.UTC(2026, 0, 4 + day)), {
				weekday: intlWidth(options?.width as Width),
			}),
	},
};
