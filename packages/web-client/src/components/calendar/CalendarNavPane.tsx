import {
	Calendar,
	CalendarDayButton,
	CalendarList,
	CalendarSidePane,
	calendarLocale,
	datesFrom,
	weekStart,
} from "@remit/ui";
import { type ComponentProps, type Ref, useState } from "react";
import { selectCalendarIds, useCalendars } from "../../hooks/calendar";
import { isoDate } from "../../lib/calendar-route";
import { useCalendarAddress, useCalendarNavigation } from "../../routing";
import { CalendarLoadFailed } from "./CalendarLoadFailed";

export const CALENDAR_SIDE_PANE_ID = "calendar-side-pane";

const instant = (date: string): Date => new Date(`${date}T00:00:00`);

/** Today is filled, and the days on screen are shaded alike. */
const DayButton = ({
	modifiers,
	...props
}: ComponentProps<typeof CalendarDayButton>) => (
	<CalendarDayButton
		{...props}
		modifiers={{
			...modifiers,
			selected: modifiers.today,
			range_start: false,
			range_end: false,
			range_middle: modifiers.selected && !modifiers.today,
		}}
	/>
);

export interface CalendarNavPaneProps {
	onNewEvent: () => void;
	newEventRef?: Ref<HTMLButtonElement>;
	/** After a day is picked, as the phone slide-over closes on it. */
	onPicked?: () => void;
	className?: string;
}

/** New event, the mini month and My calendars, bound to the address. */
export function CalendarNavPane({
	onNewEvent,
	newEventRef,
	onPicked,
	className,
}: CalendarNavPaneProps) {
	const { view, date, calendarIds } = useCalendarAddress();
	const { goToDate, setCalendarIds } = useCalendarNavigation();
	const { calendars, error, retry } = useCalendars();
	const [shown, setShown] = useState({ for: date, month: date });
	const month = shown.for === date ? shown.month : date;
	const days = view === "week" ? datesFrom(weekStart(date), 7) : [date];
	const picker = {
		className: "w-full bg-transparent p-0",
		classNames: {
			root: "w-full",
			// The days grow with the pane, so the week number centres on its row.
			week_number:
				"flex items-center text-[0.8rem] text-muted-foreground select-none",
		},
		components: { DayButton },
		locale: calendarLocale,
		ISOWeek: true,
		showWeekNumber: true,
		month: instant(month),
		onMonthChange: (next: Date) =>
			setShown({ for: date, month: isoDate(next) }),
		// Without this the picker keeps its first selection and drops later ones.
		onSelect: () => undefined,
		onDayClick: (day: Date) => {
			goToDate(isoDate(day));
			onPicked?.();
		},
	};
	const visible = new Set(selectCalendarIds(calendars, calendarIds));

	const toggle = (calendarId: string) => {
		const next = new Set(visible);
		if (next.has(calendarId)) next.delete(calendarId);
		else next.add(calendarId);
		setCalendarIds(
			next.size === calendars.length
				? []
				: calendars.map((calendar) => calendar.id).filter((id) => next.has(id)),
		);
	};

	return (
		<CalendarSidePane
			id={CALENDAR_SIDE_PANE_ID}
			className={className}
			onNewEvent={onNewEvent}
			newEventRef={newEventRef}
			month={
				<Calendar
					{...picker}
					mode="range"
					selected={{
						from: instant(days[0]),
						to: instant(days[days.length - 1]),
					}}
				/>
			}
			calendars={
				error !== null && calendars.length === 0 ? (
					<CalendarLoadFailed
						title="Couldn't load your calendars"
						error={error}
						onRetry={retry}
						compact
					/>
				) : (
					<CalendarList
						calendars={calendars}
						visible={visible}
						onToggle={toggle}
						onToggleAccount={(accountId, nextVisible) => {
							const inAccount = new Set(
								calendars
									.filter((calendar) => calendar.accountId === accountId)
									.map((calendar) => calendar.id),
							);
							const next = calendars
								.map((calendar) => calendar.id)
								.filter((id) =>
									inAccount.has(id) ? nextVisible : visible.has(id),
								);
							setCalendarIds(next.length === calendars.length ? [] : next);
						}}
					/>
				)
			}
		/>
	);
}
