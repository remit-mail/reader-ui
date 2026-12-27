/**
 * What the calendar surfaces read, and the only place they read it from.
 *
 * The seam is here, and not inside the grid, because the grid is presentational
 * and expands no recurrence of its own — the server returns instances and this
 * turns them into what the kit draws. Every caller keeps the call it makes.
 */
import type {
	CalendarColorId,
	CalendarDescriptor,
	CalendarEventData,
	CalendarTaskData,
	CalendarViewId,
} from "@remit/ui";
import { useCallback, useMemo } from "react";
import {
	agendaWindows,
	type CalendarInstanceRef,
	calendarInstanceId,
	calendarWindow,
	readCalendarInstanceId,
	useCalendarEventWeeks,
	useCalendarEventWindow,
	useCalendarSelection,
	useDrawnEvents,
	usePrefetchAdjacentWindows,
} from "./calendar";
import { toTaskData, useCalendarTasks } from "./calendar/useCalendarTasks";

export interface CalendarDataRequest {
	view: CalendarViewId;
	/** The day the view is centred on, `YYYY-MM-DD`. */
	date: string;
	/** The calendars the address has ticked; empty means every one of them. */
	calendarIds: readonly string[];
	/** The calendar's own screen: it asks again by itself while it is open. */
	staysCurrent?: boolean;
}

export interface CalendarData {
	calendars: CalendarDescriptor[];
	events: CalendarEventData[];
	colorByCalendarId: Record<string, CalendarColorId>;
	/** The zone each collection's times are read on — never the device's. */
	timeZoneByCalendarId: Record<string, string>;
	isLoading: boolean;
	/** A refusal the calendar renders itself. Null when every read succeeded. */
	error: unknown;
	retry: () => void;
	/** A task due in the window, as the API returned it last. */
	storedTask: ReturnType<typeof useCalendarTasks>["storedTask"];
	/** The tasks due in the window, as the grid draws them. */
	tasks: CalendarTaskData[];
	/** The resource and occurrence behind an event the grid selected. */
	instanceOf: (eventId: string) => CalendarInstanceRef;
	/** The events that leave their time free rather than busy. */
	freeIds: ReadonlySet<string>;
}

/** The agenda lists no tasks. */
const NO_TASKS = { tasks: [], error: null, refetch: () => undefined };

export function useCalendarData({
	view,
	date,
	calendarIds,
	staysCurrent = false,
}: CalendarDataRequest): CalendarData {
	const {
		calendars,
		colorByCalendarId,
		timeZoneByCalendarId,
		shown,
		narrowed,
		resolved,
		isLoading,
	} = useCalendarSelection(calendarIds);

	const listed = view === "agenda";
	const window = calendarWindow(view, date);
	const single = useCalendarEventWindow({
		...window,
		calendarIds: narrowed,
		enabled: resolved && !listed,
		staysCurrent,
	});
	const weeks = useCalendarEventWeeks(
		listed ? agendaWindows(date) : [],
		narrowed,
		resolved,
		staysCurrent,
	);
	const events = listed ? weeks : single;
	usePrefetchAdjacentWindows(view, date, narrowed, resolved && !listed);

	const drawnEvents = useDrawnEvents(
		events.instances,
		timeZoneByCalendarId,
		shown,
	);
	const windowTasks = useCalendarTasks(window, resolved && !listed);
	// A read that is off still answers from the cache, its last error included.
	const taskRead = listed ? NO_TASKS : windowTasks;
	const tasks = useMemo(() => taskRead.tasks.map(toTaskData), [taskRead.tasks]);
	const refetchEvents = events.refetch;
	const refetchTasks = taskRead.refetch;
	const retry = useCallback(() => {
		refetchEvents();
		void refetchTasks();
	}, [refetchEvents, refetchTasks]);

	const freeIds = useMemo(
		() =>
			new Set(
				events.instances
					.filter((instance) => instance.transparency === "Transparent")
					.map((instance) =>
						calendarInstanceId(
							instance.calendarObjectId,
							instance.recurrenceId,
						),
					),
			),
		[events.instances],
	);

	return {
		calendars,
		events: drawnEvents,
		colorByCalendarId,
		timeZoneByCalendarId,
		isLoading: isLoading || events.isLoading,
		error: events.error ?? taskRead.error,
		retry,
		storedTask: windowTasks.storedTask,
		tasks,
		instanceOf: readCalendarInstanceId,
		freeIds,
	};
}
