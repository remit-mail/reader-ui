import type { ReactNode } from "react";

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
