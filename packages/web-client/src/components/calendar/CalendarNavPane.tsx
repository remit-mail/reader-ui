import {
	Calendar,
	CalendarList,
	CalendarSidePane,
	calendarLocale,
	datesFrom,
	useSidebarCollapsed,
	weekStart,
} from "@remit/ui";
import { useState } from "react";
import { selectCalendarIds, useCalendars } from "../../hooks/calendar";
import { isoDate } from "../../lib/calendar-route";
import { useCalendarAddress, useCalendarNavigation } from "../../routing";
import { CalendarLoadFailed } from "./CalendarLoadFailed";

const instant = (date: string): Date => new Date(`${date}T00:00:00`);

export interface CalendarNavPaneProps {
	/** After a day is picked, as the slide-over closes on it. */
	onPicked?: () => void;
}

/** The mini month and My calendars, bound to the address. */
export function CalendarNavPane({ onPicked }: CalendarNavPaneProps) {
	const collapsed = useSidebarCollapsed();
	const { view, date, calendarIds } = useCalendarAddress();
	const { goToDate, setCalendarIds } = useCalendarNavigation();
	const { calendars, error, retry } = useCalendars();
	const [shown, setShown] = useState({ for: date, month: date });
	const month = shown.for === date ? shown.month : date;
	const week = datesFrom(weekStart(date), 7);
	const picker = {
		className: "w-full bg-transparent p-0",
		classNames: {
			root: "w-full",
			// The days grow with the pane, so the week number centres on its row.
			week_number:
				"flex items-center text-[0.8rem] text-muted-foreground select-none",
		},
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

	if (collapsed) return null;
	return (
		<CalendarSidePane
			month={
				view === "week" ? (
					<Calendar
						{...picker}
						mode="range"
						selected={{ from: instant(week[0]), to: instant(week[6]) }}
					/>
				) : (
					<Calendar {...picker} mode="single" selected={instant(date)} />
				)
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
