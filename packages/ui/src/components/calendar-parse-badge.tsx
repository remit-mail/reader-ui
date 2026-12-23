import { CodeXml, FileText, TextSearch } from "../icons.js";
import { cn } from "../lib/cn.js";
import type { CalendarParseMethod } from "./calendar-types.js";

/**
 * Which rung of the ladder answered. Saying so is not trivia: it is the
 * difference between a fact the sender stated and a guess the reader made, and
 * the reader is the one who has to decide how hard to check.
 */

const calendarParseLabel: Record<CalendarParseMethod, string> = {
	ics: "Attached invitation",
	markup: "Structured markup",
	pattern: "Read from the words",
};

const icons: Record<CalendarParseMethod, typeof FileText> = {
	ics: FileText,
	markup: CodeXml,
	pattern: TextSearch,
};

const tones: Record<CalendarParseMethod, string> = {
	ics: "border-success/50 text-success",
	markup: "border-link/50 text-link",
	pattern: "border-warning/50 text-warning",
};

export interface CalendarParseBadgeProps {
	method: CalendarParseMethod;
	className?: string;
}

export function CalendarParseBadge({
	method,
	className,
}: CalendarParseBadgeProps) {
	const Icon = icons[method];
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium",
				tones[method],
				className,
			)}
		>
			<Icon className="size-3" aria-hidden />
			{calendarParseLabel[method]}
		</span>
	);
}
