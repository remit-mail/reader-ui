import type { ReactNode, Ref } from "react";
import { Plus } from "../icons.js";
import { cn } from "../lib/cn.js";

export interface CalendarSidePaneProps {
	/** The mini month. */
	month: ReactNode;
	/** The calendar list, or the failure that stands in for it. */
	calendars: ReactNode;
}

/** Under Calendar in the sidebar: the mini month and My calendars. */
export function CalendarSidePane({ month, calendars }: CalendarSidePaneProps) {
	return (
		<section
			aria-label="Calendar side pane"
			className="flex min-w-0 flex-col gap-4 pt-1"
		>
			{month}
			<section aria-label="My calendars" className="flex flex-col gap-1">
				<h2 className="px-3 text-sm font-label">My calendars</h2>
				{calendars}
			</section>
		</section>
	);
}

export interface NewEventSquareProps {
	onNewEvent: () => void;
	newEventRef?: Ref<HTMLButtonElement>;
	className?: string;
}

/** New event where one pane fills the screen: it floats over the calendar. */
export function NewEventSquare({
	onNewEvent,
	newEventRef,
	className,
}: NewEventSquareProps) {
	return (
		<button
			ref={newEventRef}
			type="button"
			aria-label="New event"
			onClick={onNewEvent}
			className={cn(
				"flex size-12 items-center justify-center rounded-2xl border border-input bg-popover text-primary shadow-md outline-none hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring",
				className,
			)}
		>
			<Plus className="size-6" aria-hidden="true" />
		</button>
	);
}
