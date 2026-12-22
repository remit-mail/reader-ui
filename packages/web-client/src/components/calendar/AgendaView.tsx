import {
	AGENDA_DAYS,
	type CalendarSlotPick,
	CalendarView,
	datesBetween,
	datesFrom,
	ErrorState,
	lastDayOf,
} from "@remit/ui";
import { LoaderCircle } from "@remit/ui/icons";
import { useMemo } from "react";
import {
	agendaWindows,
	calendarInstanceId,
	deviceTimeZone,
	freeStretchesByDate,
	useCalendarFreeBusyWeeks,
} from "../../hooks/calendar";
import { useCalendarData } from "../../hooks/useCalendarData";
import { isoDate } from "../../lib/calendar-route";
import {
	useCalendarAddress,
	useCalendarNavigation,
	useOpenCalendarEvent,
} from "../../routing";

export interface AgendaViewProps {
	/** A free stretch the reader picked to start an event in. */
	onPickSlot: (pick: CalendarSlotPick) => void;
}

/** The days from the one the address names, as a list, with the free time in them. */
export function AgendaView({ onPickSlot }: AgendaViewProps) {
	const { date, calendarIds } = useCalendarAddress();
	const { openEvent } = useCalendarNavigation();
	const opened = useOpenCalendarEvent();

	const {
		events,
		colorByCalendarId,
		isLoading,
		error: readError,
		retry,
		instanceOf,
	} = useCalendarData({ view: "agenda", date, calendarIds });
	const busy = useCalendarFreeBusyWeeks(agendaWindows(date));

	/* Measured over every calendar the reader holds, not only the ones on the
	   list. Today is always listed; another day only when it holds an event. */
	const today = isoDate(new Date());
	const free = useMemo(() => {
		const listed = new Set([
			today,
			...events.flatMap((event) =>
				datesBetween(event.start.slice(0, 10), lastDayOf(event)),
			),
		]);
		return [
			...freeStretchesByDate(
				datesFrom(date, AGENDA_DAYS).filter((day) => listed.has(day)),
				busy.spans,
			).values(),
		].flat();
	}, [today, date, events, busy.spans]);

	const error = readError ?? busy.error;
	if (error !== null)
		return (
			<div className="flex h-full items-center justify-center">
				<ErrorState
					title="Couldn't load these days"
					error={error}
					onRetry={() => {
						retry();
						busy.refetch();
					}}
				/>
			</div>
		);

	/* An unanswered week drawn now would read as a week with nothing in it. */
	if (isLoading || busy.pendingWindows.size > 0)
		return (
			<div
				role="status"
				aria-label="Loading the calendar"
				className="flex h-full items-center justify-center"
			>
				<LoaderCircle className="size-6 animate-spin text-muted-foreground" />
			</div>
		);

	return (
		<CalendarView
			view="agenda"
			className="flex-1"
			date={date}
			timeZone={deviceTimeZone()}
			events={events}
			free={free}
			colorByCalendarId={colorByCalendarId}
			selectedId={
				opened
					? calendarInstanceId(
							opened.calendarObjectId,
							opened.recurrenceId ?? "",
						)
					: ""
			}
			onSelectEvent={(eventId) => {
				const instance = instanceOf(eventId);
				openEvent(instance.calendarObjectId, instance.recurrenceId);
			}}
			onPickRange={onPickSlot}
		/>
	);
}
