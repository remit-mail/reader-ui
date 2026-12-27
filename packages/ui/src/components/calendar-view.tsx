import { addDays, format, subMilliseconds } from "date-fns";
import {
	type CSSProperties,
	createContext,
	type MouseEvent,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	useSyncExternalStore,
} from "react";
import { Globe, Mail, Menu, Repeat, TriangleAlert } from "../icons.js";
import {
	clashesWith,
	type FreeStretch,
	formatSpan,
	nextStart,
	takesTime,
} from "../lib/agenda-time.js";
import {
	type CalendarDraft,
	type CalendarEntry,
	calendarEntries,
	DRAFT_ID,
	instantOf,
	slotPickOf,
} from "../lib/calendar-entries.js";
import { calendarLocale } from "../lib/calendar-locale.js";
import {
	AGENDA_DAYS,
	calendarRangeTitle,
	dateLabel,
	daysLabel,
	weekStart,
} from "../lib/calendar-range.js";
import { clickRange } from "../lib/calendar-slot-pick.js";
import { cn } from "../lib/cn.js";
import type { Density } from "./app-shell-types.js";
import type {
	CalendarColorId,
	CalendarDescriptor,
	CalendarEventData,
	CalendarSlotPick,
	CalendarTaskData,
	CalendarViewId,
} from "./calendar-types.js";
import { Badge } from "./reui/badge.js";
import {
	EventCalendar,
	type EventCalendarRenderEventProps,
	useEventCalendarSettings,
	useEventCalendarViewConfig,
} from "./reui/event-calendar/event-calendar.js";
import { EventCalendarContent } from "./reui/event-calendar/event-calendar-content.js";
import {
	EVENT_CALENDAR_FADE_TRUNCATE,
	EventCalendarEvent,
} from "./reui/event-calendar/event-calendar-event.js";
import type { EventCalendarI18nOverrides } from "./reui/event-calendar/event-calendar-i18n.js";
import {
	spansMultipleDays,
	toZoned,
	zonedStartOfDay,
} from "./reui/event-calendar/event-calendar-lib.js";
import {
	EventCalendarNav,
	EventCalendarNavNext,
	EventCalendarNavPrev,
	EventCalendarNavToday,
	EventCalendarTitle,
	EventCalendarViewSwitcher,
} from "./reui/event-calendar/event-calendar-nav.js";
import { useNow } from "./reui/event-calendar/event-calendar-time-grid.js";
import type { EventCalendarSegment } from "./reui/event-calendar/event-calendar-types.js";
import { Button } from "./ui/button.js";
import { Checkbox } from "./ui/checkbox.js";
import { TooltipProvider } from "./ui/tooltip.js";

const VIEWS: CalendarViewId[] = ["day", "week", "month", "year", "agenda"];

/** The day and week views open here, unless today is on screen. */
const FIRST_HOUR = 8;

const isoDay = (instant: Date): string => format(instant, "yyyy-MM-dd");

const clock = (instant: Date): string => format(instant, "HH:mm");

const datedClock = (instant: Date): string =>
	`${dateLabel(isoDay(instant), { day: "numeric", month: "short" })}, ${clock(instant)}`;

const agendaDate = (day: Date): string =>
	dateLabel(isoDay(day), { day: "numeric", month: "short", year: "numeric" });

const i18nFor = (view: CalendarViewId): EventCalendarI18nOverrides => ({
	labels: {
		selectView: "View",
		previous: `Previous ${view}`,
		next: `Next ${view}`,
		...(view === "agenda" && {
			events: (count) => (count === 1 ? "1 entry" : `${count} entries`),
		}),
	},
	formats: {
		timeGutter: "HH:mm",
		eventTime: "HH:mm",
		dayAria: "EEEE d MMMM yyyy",
		monthCellAriaLabel: "EEEE d MMMM yyyy",
		moreDayHeader: (day) =>
			dateLabel(isoDay(day), {
				weekday: "long",
				day: "numeric",
				month: "long",
			}),
		agendaDayHeader: agendaDate,
	},
	functions: {
		formatTitle: (shown, { date }) =>
			calendarRangeTitle(shown as CalendarViewId, isoDay(date)),
		formatDayRange: ({ start, end }) =>
			daysLabel(isoDay(start), isoDay(subMilliseconds(end, 1))),
		formatEventTime: (start, end, allDay) => {
			if (allDay) return "All day";
			const last = end > start ? subMilliseconds(end, 1) : start;
			const write = isoDay(start) === isoDay(last) ? clock : datedClock;
			return `${write(start)} - ${write(end)}`;
		},
	},
});

const zoneName = (timeZone: string, at: Date): string =>
	new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "short" })
		.formatToParts(at)
		.find((part) => part.type === "timeZoneName")?.value ?? "";

const NO_SLOTS = { selectSlot: false };

const CLASS_NAMES = {
	// The corner over the hours names the zone they are in. A phone goes without
	// this row in a day: the title has the date, and the zone is the phone's own.
	timeGridHeader:
		"in-data-[view=day]:max-md:hidden [&>:first-child]:flex [&>:first-child]:items-center [&>:first-child]:justify-end [&>:first-child]:pe-2.5 [&>:first-child]:text-muted-foreground [&>:first-child]:before:content-(--calendar-zone)",
	allDaySection:
		"max-md:not-has-data-[slot=event-calendar-all-day-bar-overlay]:hidden",
	event: cn(
		// A finger that starts on an event still scrolls; holding it lifts it.
		"touch-pan-y",
		// The task's checkbox is laid over the start of its chip.
		"has-data-task-id:ps-6",
		"has-data-declined:line-through has-data-declined:opacity-60",
		"has-data-tentative:border has-data-tentative:border-dashed has-data-tentative:border-(--ec-event-color) has-data-tentative:inset-ring-0",
		"has-data-draft-block:border has-data-draft-block:border-dashed has-data-draft-block:border-primary has-data-draft-block:shadow-md",
	),
};

/** In a phone's month, a day is one button that opens the list of its events. */
const PHONE_MONTH_CLASS_NAMES = {
	...CLASS_NAMES,
	event: cn(CLASS_NAMES.event, "min-h-11 text-sm"),
	moreIndicator:
		"absolute inset-0 flex items-end justify-end rounded-none px-2.5 pb-9",
};

const COMPACT_CLASS_NAMES = {
	...CLASS_NAMES,
	timeGrid: "[--ec-hour-height:2rem]!",
};

const CHIP = '[data-slot="event-calendar-event"]';

/** The blocks on screen under the ids they draw, reported by each block. */
const createChips = () => {
	const drawn = new Map<string, HTMLElement[]>();
	const listeners = new Set<() => void>();
	const change = (id: string, chips: HTMLElement[]) => {
		if (chips.length === 0) drawn.delete(id);
		else drawn.set(id, chips);
		for (const listener of listeners) listener();
	};
	const drawnAs = (id: string) => drawn.get(id) ?? [];
	return {
		draw: (id: string, chip: HTMLElement) => {
			change(id, [...drawnAs(id), chip]);
			return () =>
				change(
					id,
					drawnAs(id).filter((other) => other !== chip),
				);
		},
		first: (id: string): HTMLElement | null => {
			for (const [drawnId, chips] of drawn)
				if (drawnId.startsWith(id)) return chips[0];
			return null;
		},
		subscribe: (listener: () => void) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
};

const ChipsContext = createContext<ReturnType<typeof createChips> | null>(null);

const useChips = () => {
	const chips = useContext(ChipsContext);
	if (!chips) throw new Error("a calendar block outside a CalendarView");
	return chips;
};

/**
 * The block that draws an event, a task, or a series by its events' common id,
 * from its mount to its unmount.
 */
export const useCalendarChip = (id: string): HTMLElement | null => {
	const chips = useChips();
	return useSyncExternalStore(chips.subscribe, () => chips.first(id));
};

/** The ref with which a block's content reports the block. */
const useChipRef = (id: string) => {
	const chips = useChips();
	return useCallback(
		(content: HTMLElement | null) => {
			const chip = content?.closest<HTMLElement>(CHIP);
			return chip ? chips.draw(id, chip) : undefined;
		},
		[chips, id],
	);
};

const MARK = "size-2.5 shrink-0 opacity-70";

/** What is written in one block. Fabric's own content, with remit's marks. */
function EntryContent({
	occurrence,
	segment,
	view,
}: EventCalendarRenderEventProps<CalendarEntry>) {
	const { timeZone, i18n, locale } = useEventCalendarSettings();
	const { compactEventMinutes } = useEventCalendarViewConfig();
	const { event, start, end, allDay } = occurrence;
	const chipRef = useChipRef(event.id);
	const entry = event.data;
	if (!entry) throw new Error(`${event.id} is drawn without its entry`);
	const inTimeGrid = view === "day" || view === "week";
	const timedBlock =
		inTimeGrid && !allDay && !spansMultipleDays(occurrence, timeZone);
	const stacked =
		timedBlock &&
		(segment.endMin ?? 0) - (segment.startMin ?? 0) >= compactEventMinutes;
	const from = toZoned(start, timeZone);
	const time =
		view === "month"
			? format(from, i18n.formats.eventTime, { locale })
			: i18n.functions.formatEventTime(from, toZoned(end, timeZone), false, {
					locale,
				});
	const task = entry.kind === "task" ? entry.task : undefined;
	const data = entry.kind === "event" ? entry.event : undefined;
	// On a phone a month's chip has room for the title alone.
	const extra = view === "month" && "@max-[6rem]:hidden";

	return (
		<span
			ref={chipRef}
			className="contents"
			{...entryAttributes(entry, event.id)}
		>
			{!task && !timedBlock && (
				<span
					aria-hidden
					className={cn(
						"-me-0.5 size-1.5 shrink-0 rounded-full bg-(--ec-event-color)",
						extra,
					)}
				/>
			)}
			{inTimeGrid && entry.kind === "draft" && entry.inForm && (
				<span className="shrink-0 font-semibold text-primary">Draft</span>
			)}
			<span
				className={cn(
					"flex min-w-0 items-center gap-1",
					stacked && EVENT_CALENDAR_FADE_TRUNCATE,
				)}
			>
				{entry.kind === "draft" && entry.unsaved && (
					<TriangleAlert aria-hidden="true" className="size-3 shrink-0" />
				)}
				<span
					className={cn(
						"truncate font-medium",
						stacked && "@max-[10rem]:shrink-0",
						task?.completed && "line-through opacity-60",
					)}
				>
					{task
						? task.title || "(No title)"
						: entry.kind === "draft"
							? entry.title
							: event.title}
				</span>
				{data && data.recurrenceRule !== "" && (
					<Repeat aria-hidden="true" className={cn(MARK, extra)} />
				)}
				{data && data.threadId !== "" && (
					<Mail aria-hidden="true" className={cn(MARK, extra)} />
				)}
				{data?.zoneCertainty === "ambiguous" && (
					<Globe aria-hidden="true" className={cn(MARK, "text-warning")} />
				)}
			</span>
			{!allDay && segment.isStart && (
				<span
					className={cn(
						"text-muted-foreground",
						stacked
							? EVENT_CALENDAR_FADE_TRUNCATE
							: "hidden truncate @[8rem]:inline",
						view === "month" && "shrink-0",
					)}
				>
					{time}
				</span>
			)}
		</span>
	);
}

/** Completes a task where it is drawn, without opening it. */
function TaskCheck({
	task,
	onToggle,
}: {
	task: CalendarTaskData;
	onToggle: () => void;
}) {
	return (
		<Checkbox
			aria-label={task.title || "(No title)"}
			checked={task.completed}
			onCheckedChange={onToggle}
			className="absolute start-1.5 top-1/2 size-3.5 -translate-y-1/2 rounded-sm not-data-checked:border-foreground/60 after:-inset-1 dark:bg-transparent"
		/>
	);
}

const entryAttributes = (entry: CalendarEntry, id: string) => {
	switch (entry.kind) {
		case "event":
			return {
				"data-event-id": id,
				"data-declined": entry.event.myRsvp === "declined" ? "" : undefined,
				"data-tentative":
					entry.event.myRsvp === "tentative" ||
					entry.event.status === "tentative"
						? ""
						: undefined,
			};
		case "task":
			return { "data-task-id": id };
		case "draft":
			return { "data-draft-block": "" };
		case "free":
			return {};
	}
};

const AGENDA_TIME =
	"w-28 shrink-0 truncate text-muted-foreground tabular-nums sm:w-40";
const AGENDA_FREE_DOT =
	"size-2 shrink-0 rounded-full border border-dashed border-muted-foreground";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The minutes booked over every calendar, by date. */
type BookedDays = ReadonlyMap<string, number>;

const NOTHING_BOOKED: BookedDays = new Map();
const NONE_FREE: ReadonlySet<string> = new Set();

interface AgendaContentProps
	extends EventCalendarRenderEventProps<CalendarEntry> {
	now: Date;
	/** When the next event starts. */
	next: number;
	calendarName: string;
	clashes: boolean;
}

/** One agenda row: when, the calendar's dot, what, whose and where. */
function AgendaContent({
	occurrence,
	segment,
	now,
	next,
	calendarName,
	clashes,
}: AgendaContentProps) {
	const { timeZone, i18n } = useEventCalendarSettings();
	const { event, start, end, allDay } = occurrence;
	const chipRef = useChipRef(event.id);
	const entry = event.data;
	if (!entry) throw new Error(`${event.id} is drawn without its entry`);
	const from = toZoned(start, timeZone);
	const to = toZoned(end, timeZone);
	const dayStart = zonedStartOfDay(segment.day, timeZone);
	const dayEnd = addDays(toZoned(dayStart, timeZone), 1);
	const startsBefore = from < dayStart;
	const endsAfter = to > dayEnd;
	const time =
		allDay || (startsBefore && endsAfter)
			? i18n.labels.allDay
			: endsAfter
				? i18n.labels.timeFrom(clock(from))
				: startsBefore
					? i18n.labels.timeUntil(clock(to))
					: i18n.functions.formatEventTime(from, to, false);
	const data = entry.kind === "event" ? entry.event : undefined;
	const timed = data !== undefined && takesTime(data);
	const isNow =
		timed && start <= now && now < end && dayStart <= now && now < dayEnd;
	const isNext = timed && start.getTime() === next && !startsBefore;
	const wait = next - now.getTime();
	const details = [calendarName, data?.location].filter(Boolean).join(" · ");

	return (
		<span
			ref={chipRef}
			className="contents"
			{...entryAttributes(entry, event.id)}
		>
			<span className={AGENDA_TIME}>{time}</span>
			<span
				aria-hidden
				className={
					data
						? "size-2 shrink-0 rounded-full bg-(--ec-event-color)"
						: AGENDA_FREE_DOT
				}
			/>
			<span className="flex min-w-0 flex-col gap-x-3 sm:flex-row sm:items-center">
				<span className="flex min-w-0 items-center gap-2">
					<span
						className={cn("truncate text-sm", !data && "text-muted-foreground")}
					>
						{event.title}
					</span>
					{data && data.recurrenceRule !== "" && (
						<Repeat aria-hidden="true" className={MARK} />
					)}
					{data && data.threadId !== "" && (
						<Mail aria-hidden="true" className={MARK} />
					)}
					{data?.zoneCertainty === "ambiguous" && (
						<Globe aria-hidden="true" className={cn(MARK, "text-warning")} />
					)}
				</span>
				<span className="flex min-w-0 items-center gap-2">
					{isNow && <Badge variant="primary-light">Now</Badge>}
					{isNext && (
						<Badge variant="outline">
							{wait < DAY
								? `Next in ${formatSpan(Math.ceil(wait / MINUTE))}`
								: "Next"}
						</Badge>
					)}
					{clashes && <Badge variant="warning-light">Clash</Badge>}
					<span className="truncate text-muted-foreground">{details}</span>
				</span>
			</span>
		</span>
	);
}

/** An agenda day's bar: the day, the hours booked on it and its date. */
function AgendaDayHeader({
	day,
	isToday,
	bookedByDate,
}: {
	day: Date;
	isToday: boolean;
	bookedByDate: BookedDays;
}) {
	const { timeZone, locale } = useEventCalendarSettings();
	const zoned = toZoned(day, timeZone);
	const booked = bookedByDate.get(isoDay(zoned)) ?? 0;
	return (
		<>
			<span className={cn("font-semibold", isToday && "text-primary")}>
				{format(zoned, "EEEE", { locale })}
			</span>
			<span className="grow truncate text-muted-foreground">
				{booked > 0 && `${formatSpan(booked)} booked`}
			</span>
			<span className="shrink-0 font-medium text-muted-foreground tabular-nums">
				{agendaDate(zoned)}
			</span>
		</>
	);
}

const AGENDA_EMPTY_ROW =
	"flex w-full items-center gap-3 border-b px-4 py-2.5 text-start text-sm text-muted-foreground";

/**
 * A run of days without entries. Those with nothing booked are one row that
 * starts an event on the first; one booked in a calendar not shown says so.
 */
function AgendaEmptyDays({
	days,
	bookedByDate,
	onPick,
}: {
	days: Date[];
	bookedByDate: BookedDays;
	onPick?: (range: CalendarSlotPick) => void;
}) {
	const { timeZone } = useEventCalendarSettings();
	const runs: { dates: string[]; booked: number }[] = [];
	for (const day of days) {
		const date = isoDay(toZoned(day, timeZone));
		const booked = bookedByDate.get(date) ?? 0;
		const last = runs.at(-1);
		if (booked === 0 && last?.booked === 0) last.dates.push(date);
		else runs.push({ dates: [date], booked });
	}
	return runs.map(({ dates, booked }) => {
		const when = daysLabel(dates[0], dates[dates.length - 1]);
		return booked > 0 ? (
			<div key={dates[0]} className={AGENDA_EMPTY_ROW}>
				<span className={AGENDA_TIME}>{when}</span>
				<span
					aria-hidden
					className="size-2 shrink-0 rounded-full bg-muted-foreground"
				/>
				<span className="truncate">
					{formatSpan(booked)} booked, not shown here
				</span>
			</div>
		) : (
			<button
				key={dates[0]}
				type="button"
				className={cn(
					AGENDA_EMPTY_ROW,
					"transition-colors outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
				)}
				onClick={() => onPick?.(clickRange(dates[0], 10 * 60))}
			>
				<span className={AGENDA_TIME}>{when}</span>
				<span aria-hidden className={AGENDA_FREE_DOT} />
				<span className="truncate">
					{dates.length === 1
						? "Nothing booked"
						: `${dates.length} days with nothing booked`}
				</span>
			</button>
		);
	});
}

/** One dot for each event of a day, in its calendar's colour. */
function DayDots({
	segments,
}: {
	segments: EventCalendarSegment<CalendarEntry>[];
}) {
	return (
		<span className="flex flex-wrap justify-end gap-1">
			{segments.map(({ occurrence: { key, event } }) => (
				<span
					key={key}
					aria-hidden
					className="size-1.5 rounded-full"
					style={{ backgroundColor: event.color }}
				/>
			))}
			<span className="sr-only">
				{segments.length === 1 ? "1 entry" : `${segments.length} entries`}
			</span>
		</span>
	);
}

const renderEntry = (props: EventCalendarRenderEventProps<CalendarEntry>) => (
	<EntryContent {...props} />
);

const isModifiedClick = (click: MouseEvent): boolean =>
	click.metaKey || click.ctrlKey || click.shiftKey || click.altKey;

/** The way from a day in the week or the month to that day on its own. */
function DayLink({
	day,
	onOpen,
	href,
	className,
	children,
}: {
	day: Date;
	onOpen: (date: string) => void;
	href?: (date: string) => string;
	className?: string;
	children?: ReactNode;
}) {
	const { timeZone, locale } = useEventCalendarSettings();
	const zoned = toZoned(day, timeZone);
	const date = isoDay(zoned);
	return (
		<a
			href={href?.(date)}
			aria-label={`Open ${format(zoned, "EEEE d MMMM yyyy", { locale })}`}
			className={cn(
				"rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
				className,
			)}
			onPointerDown={(press) => press.stopPropagation()}
			onClick={(click) => {
				click.stopPropagation();
				if (isModifiedClick(click)) return;
				click.preventDefault();
				onOpen(date);
			}}
		>
			{children}
		</a>
	);
}

export interface CalendarViewProps {
	view: CalendarViewId;
	/** The day the address names, `YYYY-MM-DD`. */
	date: string;
	/** The zone every time is read and written in. */
	timeZone: string;
	views?: CalendarViewId[];
	/**
	 * A phone's screen: a day in the month is its dots, and the agenda lists what
	 * is planned and nothing else.
	 */
	phone?: boolean;
	density?: Density;
	events: readonly CalendarEventData[];
	tasks?: readonly CalendarTaskData[];
	free?: readonly FreeStretch[];
	/** What the agenda calls booked, whether or not its calendar is shown. */
	booked?: BookedDays;
	/** The events that leave their time free, which clash with nothing. */
	freeIds?: ReadonlySet<string>;
	draft?: CalendarDraft;
	colorByCalendarId: Readonly<Record<string, CalendarColorId>>;
	/** Names each event's calendar in the agenda. */
	calendars?: readonly CalendarDescriptor[];
	/** The open event or task. */
	selectedId?: string;
	canMove?: (eventId: string) => boolean;
	onMoveEvent?: (eventId: string, range: CalendarSlotPick) => void;
	onSelectEvent: (eventId: string) => void;
	onSelectTask?: (calendarTaskId: string) => void;
	onToggleTask?: (calendarTaskId: string) => void;
	/** A click on one empty slot, as the hour or the day it lands on. */
	onClickSlot?: (range: CalendarSlotPick) => void;
	/** A range dragged out, a draft moved, or a free stretch picked. */
	onPickRange?: (range: CalendarSlotPick) => void;
	onOpenDay?: (date: string) => void;
	onChangeView?: (view: CalendarViewId) => void;
	dayHref?: (date: string) => string;
	children?: ReactNode;
	className?: string;
}

/**
 * Remit's calendar on Fabric's event calendar: events, tasks, free time and the
 * draft in, picks and moves out. It holds nothing, so what is on screen is
 * always what the address and the reads say.
 */
export function CalendarView({
	view,
	date,
	timeZone,
	views = VIEWS,
	phone = false,
	density = "comfortable",
	events,
	tasks,
	free,
	booked = NOTHING_BOOKED,
	freeIds = NONE_FREE,
	draft,
	colorByCalendarId,
	calendars = [],
	selectedId = "",
	canMove,
	onMoveEvent,
	onSelectEvent,
	onSelectTask,
	onToggleTask,
	onClickSlot,
	onPickRange,
	onOpenDay,
	onChangeView,
	dayHref,
	children,
	className,
}: CalendarViewProps) {
	const [chips] = useState(createChips);
	const dots = phone && view === "month";
	const entries = useMemo(
		() =>
			calendarEntries({
				events,
				tasks,
				free,
				draft,
				colorByCalendarId,
				canMove,
				timeZone,
			}),
		[events, tasks, free, draft, colorByCalendarId, canMove, timeZone],
	);
	const anchor = useMemo(
		() => instantOf(date, "00:00", timeZone),
		[date, timeZone],
	);
	const i18n = useMemo(() => i18nFor(view), [view]);
	const selection = useMemo(
		() => ({
			eventKeys: entries
				.filter((entry) => entry.id === selectedId)
				.map((entry) => `${entry.id}::${entry.start.toISOString()}`),
			slot: null,
		}),
		[entries, selectedId],
	);
	const scrollToHour = useMemo(() => {
		const now = toZoned(new Date(), timeZone);
		const today = isoDay(now);
		const inView =
			view === "day" ? date === today : weekStart(date) === weekStart(today);
		return inView
			? Math.max(0, now.getHours() + now.getMinutes() / 60 - 1.5)
			: FIRST_HOUR;
	}, [view, date, timeZone]);

	const now = useNow();
	// Next is only known when the list runs from now or earlier.
	const next =
		anchor <= now ? nextStart(events, now) : Number.POSITIVE_INFINITY;

	/* A finger that lifted an event or a range drags it: the browser would
	   otherwise take the same movement for a scroll and cancel the drag. */
	useEffect(() => {
		const hold = (event: TouchEvent) => {
			if (document.body.classList.contains("ec-dragging"))
				event.preventDefault();
		};
		document.addEventListener("touchmove", hold, { passive: false });
		return () => document.removeEventListener("touchmove", hold);
	}, []);

	return (
		<ChipsContext value={chips}>
			<EventCalendar<CalendarEntry>
				className={className}
				style={
					{
						"--calendar-zone": `"${zoneName(timeZone, anchor)}"`,
					} as CSSProperties
				}
				view={view}
				views={views}
				date={anchor}
				timeZone={timeZone}
				locale={calendarLocale}
				weekStartsOn={1}
				fixedWeeks={false}
				slotDuration={60}
				agendaDayCount={AGENDA_DAYS}
				scrollToHour={scrollToHour}
				enableShortcuts={false}
				i18n={i18n}
				events={entries}
				selection={selection}
				classNames={
					dots
						? PHONE_MONTH_CLASS_NAMES
						: density === "compact"
							? COMPACT_CLASS_NAMES
							: CLASS_NAMES
				}
				maxEventsPerCell={dots ? 0 : undefined}
				renderMoreIndicator={
					dots ? ({ segments }) => <DayDots segments={segments} /> : undefined
				}
				renderMoreContent={
					dots && onOpenDay
						? ({ day, segments }) => (
								<>
									<DayLink
										day={day}
										onOpen={onOpenDay}
										href={dayHref}
										className="flex min-h-11 items-center px-1 text-sm font-medium"
									>
										{format(toZoned(day, timeZone), "EEEE d MMMM", {
											locale: calendarLocale,
										})}
									</DayLink>
									<div className="flex max-h-64 flex-col gap-1 overflow-y-auto p-1">
										{segments.map((segment) => (
											<EventCalendarEvent
												key={segment.occurrence.key}
												segment={segment}
											/>
										))}
									</div>
								</>
							)
						: undefined
				}
				renderEvent={renderEntry}
				renderAgendaEvent={(props) => {
					const entry = props.occurrence.event.data;
					const event = entry?.kind === "event" ? entry.event : undefined;
					return (
						<AgendaContent
							{...props}
							now={now}
							next={phone ? Number.POSITIVE_INFINITY : next}
							calendarName={
								calendars.find(({ id }) => id === event?.calendarId)?.name ?? ""
							}
							clashes={
								event !== undefined &&
								takesTime(event) &&
								!freeIds.has(event.id) &&
								clashesWith(event, events, {
									ignoreIds: [event.id, ...freeIds],
								}).length > 0
							}
						/>
					);
				}}
				renderAgendaDayHeader={({ day, isToday }) => (
					<AgendaDayHeader day={day} isToday={isToday} bookedByDate={booked} />
				)}
				renderAgendaEmptyDays={
					phone
						? undefined
						: ({ days }) => (
								<AgendaEmptyDays
									days={days}
									bookedByDate={booked}
									onPick={onPickRange}
								/>
							)
				}
				renderDayHeader={
					onOpenDay &&
					(({ day, view: shown }) =>
						shown === "week" ? (
							<DayLink day={day} onOpen={onOpenDay} href={dayHref}>
								{format(toZoned(day, timeZone), "EEE d", {
									locale: calendarLocale,
								})}
							</DayLink>
						) : null)
				}
				renderMonthCell={
					onOpenDay &&
					(({ day, overflowCount, defaultContent }) => (
						<>
							{defaultContent}
							{/* A day with dots opens its list, which leads on to the day. */}
							{!(dots && overflowCount > 0) && (
								<DayLink
									day={day}
									onOpen={onOpenDay}
									href={dayHref}
									className={cn(
										"absolute",
										dots ? "inset-0" : "right-1 bottom-1 size-6 rounded-full",
									)}
								/>
							)}
						</>
					))
				}
				renderEventControl={({ occurrence: { event } }) =>
					event.data?.kind === "task" && (
						<TaskCheck
							task={event.data.task}
							onToggle={() => onToggleTask?.(event.id)}
						/>
					)
				}
				onEventClick={({ event }) => {
					const entry = event.data;
					if (entry?.kind === "event") onSelectEvent(event.id);
					if (entry?.kind === "free") onPickRange?.(entry.range);
					if (entry?.kind === "task") onSelectTask?.(event.id);
				}}
				canDropEvent={(update) =>
					update.allDay === (update.event.allDay ?? false)
				}
				onEventUpdate={({ event, start, end, allDay }) => {
					const range = slotPickOf(start, end, allDay, timeZone);
					if (event.id === DRAFT_ID) onPickRange?.(range);
					else onMoveEvent?.(event.id, range);
					return true;
				}}
				interactions={onPickRange ? undefined : NO_SLOTS}
				onSlotClick={({ date: start, end, allDay }) =>
					onClickSlot?.(
						slotPickOf(
							start,
							end ?? addDays(toZoned(start, timeZone), 1),
							allDay,
							timeZone,
						),
					)
				}
				onSelectSlot={({ start, end, allDay }) =>
					onPickRange?.(slotPickOf(start, end, allDay, timeZone))
				}
				onDayClick={(day) => onOpenDay?.(isoDay(toZoned(day, timeZone)))}
				onViewChange={(next) => onChangeView?.(next as CalendarViewId)}
			>
				{children ?? <EventCalendarContent />}
			</EventCalendar>
		</ChipsContext>
	);
}

export interface CalendarViewToolbarProps {
	/** The ISO week on screen; absent hides it. */
	weekNumber?: number;
	onPrev: () => void;
	onNext: () => void;
	onToday: () => void;
	/** The side pane the menu button shows and hides. */
	sidePane?: { open: boolean; onToggle: () => void };
	/** Controls the view owns, at the far end. */
	trailing?: ReactNode;
	touch?: boolean;
}

/**
 * Fabric's calendar nav with remit's side pane button, week number and density.
 * On a narrow screen the title takes a line of its own, so it is never cut.
 */
export function CalendarViewToolbar({
	weekNumber,
	onPrev,
	onNext,
	onToday,
	sidePane,
	trailing,
	touch = false,
}: CalendarViewToolbarProps) {
	const target = touch ? "h-11 min-w-11" : undefined;
	return (
		<EventCalendarNav role="toolbar" aria-label="Calendar">
			<TooltipProvider delay={600}>
				{sidePane && (
					<Button
						variant="ghost"
						size="icon-sm"
						className={target}
						aria-label="Side pane"
						aria-expanded={sidePane.open}
						onClick={sidePane.onToggle}
					>
						<Menu aria-hidden="true" className="size-4" />
					</Button>
				)}
				<EventCalendarNavToday className={target} onClick={onToday} />
				<EventCalendarViewSwitcher className={target} />
				<div className="flex items-center">
					<EventCalendarNavPrev className={target} onClick={onPrev} />
					<EventCalendarNavNext className={target} onClick={onNext} />
				</div>
				<div className="ms-3 flex min-w-0 items-baseline gap-2">
					<EventCalendarTitle render={(props) => <h1 {...props} />} />
					{weekNumber !== undefined && (
						<span className="shrink-0 text-muted-foreground">
							Week {weekNumber}
						</span>
					)}
				</div>
				<div className="grow" />
				{trailing}
			</TooltipProvider>
		</EventCalendarNav>
	);
}

export { EventCalendarContent as CalendarViewContent };
