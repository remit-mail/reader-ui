import { Globe, Mail, Repeat } from "../icons.js";
import { calendarColorClasses } from "../lib/calendar-color.js";
import { cn } from "../lib/cn.js";
import type {
	CalendarColorId,
	RsvpState,
	ZoneCertainty,
} from "./calendar-types.js";

export interface CalendarEventChipProps {
	title: string;
	/** Rendered ahead of the title; empty for an all-day entry. */
	timeText: string;
	color: CalendarColorId;
	/** The reader's own reply. A declined event dims; it never recolours. */
	rsvp: RsvpState;
	status: "confirmed" | "tentative";
	/** Carries the mail mark that says this event has a thread behind it. */
	hasThread: boolean;
	isRecurring: boolean;
	zoneCertainty: ZoneCertainty;
	selected: boolean;
	onClick: () => void;
}

/**
 * One event outside the calendar's own views, such as beside a mail. The
 * calendar's hue is the only colour it carries; the RSVP and the zone ride on
 * shape and mark instead, so a declined event in a green calendar still reads as
 * green and as declined.
 */
export function CalendarEventChip({
	title,
	timeText,
	color,
	rsvp,
	status,
	hasThread,
	isRecurring,
	zoneCertainty,
	selected,
	onClick,
}: CalendarEventChipProps) {
	const hue = calendarColorClasses(color);
	const provisional = rsvp === "tentative" || status === "tentative";
	const zoneAmbiguous = zoneCertainty === "ambiguous";

	return (
		<button
			type="button"
			onClick={onClick}
			aria-pressed={selected}
			className={cn(
				"flex w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-md border-l-2 px-1.5 py-0.5 text-left text-xs outline-none transition-colors",
				"focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
				hue.soft,
				hue.rail,
				provisional && "border-y border-r border-dashed",
				provisional && hue.border,
				rsvp === "declined" && "opacity-60",
				selected && "ring-2 ring-ring",
			)}
		>
			<span
				className={cn(
					"flex min-w-0 items-center gap-1",
					rsvp === "declined" && "line-through",
				)}
			>
				{timeText !== "" && (
					<span className="shrink-0 tabular-nums opacity-80">{timeText}</span>
				)}
				<span className="truncate font-medium">{title}</span>
			</span>
			{(isRecurring || hasThread || zoneAmbiguous) && (
				<span className="ml-auto flex shrink-0 items-center gap-1">
					{isRecurring && <Repeat className="size-2.5" aria-label="Repeats" />}
					{hasThread && <Mail className="size-2.5" aria-label="From mail" />}
					{zoneAmbiguous && (
						<Globe
							className="size-2.5 text-warning"
							aria-label="Unclear zone"
						/>
					)}
				</span>
			)}
		</button>
	);
}
