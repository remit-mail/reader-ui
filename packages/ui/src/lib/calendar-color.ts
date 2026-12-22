import type { CalendarColorId } from "../components/calendar-types.js";

/**
 * A calendar's hue is data, so the utility names cannot be built by
 * interpolation — Tailwind only sees class strings it can read in source.
 * Every calendar colour therefore names its utilities once, here, and every
 * calendar surface reads them from this table.
 */
export interface CalendarColorClasses {
	/** Solid fill: the swatch, the dot, the left rail of a chip. */
	solid: string;
	/** Tinted fill for the body of a chip or a day cell, with its own text. */
	soft: string;
	/** Text and icons on a plain surface. */
	text: string;
	/** Hairline in the calendar's own hue. */
	border: string;
	/** Border on the leading edge only — the rail a timed chip carries. */
	rail: string;
}

const table: Record<CalendarColorId, CalendarColorClasses> = {
	"cal-1": {
		solid: "bg-[var(--fabric-chart-1)]",
		soft: "tint [--c:var(--fabric-chart-1)]",
		text: "text-[var(--fabric-chart-1)]",
		border: "border-[var(--fabric-chart-1)]",
		rail: "border-l-[var(--fabric-chart-1)]",
	},
	"cal-2": {
		solid: "bg-[var(--fabric-chart-2)]",
		soft: "tint [--c:var(--fabric-chart-2)]",
		text: "text-[var(--fabric-chart-2)]",
		border: "border-[var(--fabric-chart-2)]",
		rail: "border-l-[var(--fabric-chart-2)]",
	},
	"cal-3": {
		solid: "bg-[var(--fabric-chart-3)]",
		soft: "tint [--c:var(--fabric-chart-3)]",
		text: "text-[var(--fabric-chart-3)]",
		border: "border-[var(--fabric-chart-3)]",
		rail: "border-l-[var(--fabric-chart-3)]",
	},
	"cal-4": {
		solid: "bg-[var(--fabric-chart-4)]",
		soft: "tint [--c:var(--fabric-chart-4)]",
		text: "text-[var(--fabric-chart-4)]",
		border: "border-[var(--fabric-chart-4)]",
		rail: "border-l-[var(--fabric-chart-4)]",
	},
	"cal-5": {
		solid: "bg-[var(--fabric-chart-5)]",
		soft: "tint [--c:var(--fabric-chart-5)]",
		text: "text-[var(--fabric-chart-5)]",
		border: "border-[var(--fabric-chart-5)]",
		rail: "border-l-[var(--fabric-chart-5)]",
	},
	"cal-6": {
		solid: "bg-[var(--fabric-chart-6)]",
		soft: "tint [--c:var(--fabric-chart-6)]",
		text: "text-[var(--fabric-chart-6)]",
		border: "border-[var(--fabric-chart-6)]",
		rail: "border-l-[var(--fabric-chart-6)]",
	},
};

export function calendarColorClasses(
	color: CalendarColorId,
): CalendarColorClasses {
	return table[color];
}

/** The hue itself, for a surface that takes a colour instead of a class. */
export const calendarColorValue = (color: CalendarColorId): string =>
	`var(--fabric-chart-${color.slice("cal-".length)})`;
