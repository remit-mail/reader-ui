import type { ReactNode } from "react";
import { Sparkles } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
} from "./ui/empty.js";

export interface CalendarSuggestionListItem {
	id: string;
	card: ReactNode;
}

export interface CalendarSuggestionListProps {
	items: readonly CalendarSuggestionListItem[];
	className?: string;
}

/** Readings waiting on a decision, one under the other, each with its own buttons. */
export function CalendarSuggestionList({
	items,
	className,
}: CalendarSuggestionListProps) {
	if (items.length === 0)
		return (
			<Empty className={className}>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<Sparkles aria-hidden />
					</EmptyMedia>
					<EmptyDescription>
						Nothing in your mail is waiting on a decision about time.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	return (
		<ul
			aria-label="Suggested events"
			className={cn("flex min-h-0 flex-col gap-3 overflow-y-auto", className)}
		>
			{items.map((item) => (
				<li key={item.id}>{item.card}</li>
			))}
		</ul>
	);
}
