import type { RemitImapCalendarSchedulingSend } from "@remit/api-http-client/types.gen.ts";
import {
	CalendarInvitationsNotSent,
	type CalendarSlotPick,
	CalendarView,
	CalendarViewContent,
	type CalendarViewId,
	CalendarViewToolbar,
	clickRange,
	type Density,
	datesFrom,
	heldRange,
	isoWeek,
	SidePanel,
	Tabs,
	TabsList,
	TabsTrigger,
	useCalendarChip,
	weekStart,
} from "@remit/ui";
import { LoaderCircle, Plus } from "@remit/ui/icons";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	calendarInstanceId,
	deviceTimeZone,
	useAgendaFreeTime,
	useCalendars,
	useCalendarTaskWrites,
	useSendsFollowUp,
} from "../../hooks/calendar";
import { holdsTyped } from "../../hooks/calendar/draft-session";
import { useCalendarRefresh } from "../../hooks/calendar/useCalendarRefresh";
import { useDraftSession } from "../../hooks/calendar/useDraftSession";
import { useCalendarData } from "../../hooks/useCalendarData";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { calendarEventReportHref } from "../../lib/calendar-report";
import {
	isoDate,
	shownCalendarView,
	stepCalendarDate,
} from "../../lib/calendar-route";
import {
	CALENDAR_DENSITY_KEY,
	readDensity,
	writeDensity,
} from "../../lib/density";
import { searchFromRange } from "../../lib/new-event-range";
import {
	useCalendarAddress,
	useCalendarNavigation,
	useEditingEvent,
	useHoldDraft,
	useIsWritingEvent,
	useOpenCalendarEvent,
	useOpenCalendarTask,
	useOpenPanel,
	useSetOpenPanel,
} from "../../routing";
import { usePageAction } from "../layout/page-action";
import { useErrorBanners } from "../ui/error-banner-context";
import {
	AddCalendarButton,
	AddCalendarLine,
	AddCalendarPanel,
} from "./AddCalendar";
import { CalendarLoadFailed } from "./CalendarLoadFailed";
import { CalendarNavPane } from "./CalendarNavPane";
import { CalendarQuickCreate } from "./CalendarQuickCreate";
import { CalendarSessionContext } from "./CalendarSession";
import { DiscardDraftPrompt } from "./DiscardDraftPrompt";
import { useEventMoves } from "./EventMoves";
import { PendingSuggestions } from "./PendingSuggestions";

const PHONE_VIEWS: CalendarViewId[] = ["day", "month", "agenda"];

const FAILED_TITLE = {
	year: "Couldn't load this year",
	month: "Couldn't load this month",
	week: "Couldn't load this week",
	day: "Couldn't load this day",
	agenda: "Couldn't load these days",
} as const;

/** Focuses a saved event as soon as the calendar draws it. */
function SavedEventFocus({
	calendarObjectId,
	onFocused,
}: {
	calendarObjectId: string;
	onFocused: () => void;
}) {
	const chip = useCalendarChip(calendarObjectId);
	useEffect(() => {
		if (!chip) return;
		chip.focus();
		onFocused();
	}, [chip, onFocused]);
	return null;
}

export interface CalendarScreenProps {
	isPhone: boolean;
	/** What the route below the view has open: an event, the editor. */
	detail: ReactNode;
}

/**
 * The calendar's own screen: the toolbar across the top and the view under it,
 * with the grid taking the whole width the panes leave.
 */
export function CalendarScreen({ isPhone, detail }: CalendarScreenProps) {
	useCalendarRefresh({ staysCurrent: true });
	const { view, date, calendarIds } = useCalendarAddress();
	const {
		events: storedEvents,
		calendars,
		timeZoneByCalendarId,
		colorByCalendarId,
		isLoading,
		error,
		retry,
		instanceOf,
		freeIds,
		tasks,
		storedTasks,
	} = useCalendarData({ view, date, calendarIds, staysCurrent: true });
	const listed = view === "agenda";
	const freeTime = useAgendaFreeTime(date, storedEvents, listed);
	const { updateTask } = useCalendarTaskWrites();
	const { errors, pushError } = useErrorBanners();
	const toggleTask = useCallback(
		function toggle(calendarTaskId: string) {
			const task = storedTasks.find(
				(candidate) => candidate.calendarTaskId === calendarTaskId,
			);
			if (!task)
				throw new Error(`task ${calendarTaskId} is drawn but was not read`);
			void updateTask(task, { completed: !task.completed }).then((outcome) => {
				if (outcome.kind === "written") return;
				const why =
					outcome.kind === "conflict"
						? "it changed while you were looking at it."
						: outcome.kind === "gone"
							? "it was deleted or moved."
							: outcome.message;
				const isOutdated = outcome.kind !== "refused";
				pushError({
					title: "Couldn't save this task",
					detail: `${task.summary}: ${why}`,
					reportDetail: why,
					target: calendarTaskId,
					onRetry: isOutdated ? retry : () => toggle(calendarTaskId),
					retryLabel: isOutdated ? "Reload the week" : undefined,
				});
			});
		},
		[storedTasks, updateTask, pushError, retry],
	);
	const [sends, setSends] = useState<RemitImapCalendarSchedulingSend[]>([]);
	const trackSends = useCallback(
		(next: readonly RemitImapCalendarSchedulingSend[]) => setSends([...next]),
		[],
	);
	const followUp = useSendsFollowUp(sends);
	const moves = useEventMoves(
		storedEvents,
		calendars,
		timeZoneByCalendarId,
		retry,
	);
	const events = moves.events;
	const {
		goToView,
		goToToday,
		goToDate,
		openEvent,
		openTask,
		openNewEvent,
		closeToView,
		changeSuggestionFirst,
		zoomToDay,
		dayHref,
	} = useCalendarNavigation();
	const editingEvent = useEditingEvent();
	const routedEvent = useOpenCalendarEvent();
	const openedEvent = editingEvent ? undefined : routedEvent;
	const openedTask = useOpenCalendarTask();
	const isWriting = useIsWritingEvent();
	const [density, setDensity] = useState(() =>
		readDensity(CALENDAR_DENSITY_KEY),
	);
	const changeDensity = useCallback((next: Density) => {
		writeDensity(CALENDAR_DENSITY_KEY, next);
		setDensity(next);
	}, []);

	const selectEvent = useCallback(
		(eventId: string) => {
			const instance = instanceOf(eventId);
			openEvent(instance.calendarObjectId, instance.recurrenceId);
		},
		[instanceOf, openEvent],
	);

	const hasDetail = isWriting;
	// Desktop has the mini month and the calendars in the sidebar. Without that
	// room they are a sheet.
	const isDesktop = useIsDesktop();
	const navOpen = useOpenPanel() === "nav" && !isDesktop;
	const setOpenPanel = useSetOpenPanel();
	const [added, setAdded] = useState("");
	const closeNav = () => {
		setAdded("");
		setOpenPanel(undefined);
	};
	const {
		session,
		dispatch,
		takeGesture,
		setOrigin,
		requestClose,
		carriedFocus,
		focusSaved,
		savedEvent,
		savedFocused,
	} = useDraftSession({
		layers: {
			eventPopup: openedEvent !== undefined || openedTask !== undefined,
			sidebar: isWriting,
			nav: navOpen,
		},
		isPhone,
		closeToView,
		closeNav,
	});
	const titleRef = useRef<HTMLInputElement>(null);
	const focusTitle = useCallback(() => titleRef.current?.focus(), []);
	const holdsDraft = holdsTyped(session);
	const { waiting, proceed, stay } = useHoldDraft(holdsDraft, isPhone);
	useEffect(() => {
		if (waiting && session.mode === "idle") proceed();
	}, [waiting, proceed, session.mode]);
	useHoldUpdates(isWriting || session.mode !== "idle");
	const moreOptions = useCallback(
		(focusedLabel: string) => {
			if (session.mode !== "quick") return;
			carriedFocus.current = focusedLabel;
			dispatch({ type: "expand" });
			openNewEvent(searchFromRange(session.draft.range, deviceTimeZone()));
		},
		[session, carriedFocus, dispatch, openNewEvent],
	);
	const sessionValue = useMemo(
		() => ({
			session,
			dispatch,
			requestClose,
			carriedFocus,
			focusSaved,
			trackSends,
		}),
		[session, dispatch, requestClose, carriedFocus, focusSaved, trackSends],
	);
	const draft = useMemo(
		() =>
			session.mode === "idle"
				? undefined
				: {
						range: session.draft.range,
						title: session.draft.title,
						unsaved: session.mode === "quick" && session.status === "failed",
						inForm: session.mode === "sidebar",
					},
		[session],
	);
	const shown = shownCalendarView(view, isPhone);
	// The month still draws the event being edited, so its draft would be a second block.
	const hidesDraft =
		listed || (shown === "month" && editingEvent !== undefined);
	const pickRange = useCallback(
		(range: CalendarSlotPick) =>
			takeGesture({ type: "range", range: isPhone ? heldRange(range) : range }),
		[takeGesture, isPhone],
	);
	const selectedEventId = openedEvent
		? calendarInstanceId(
				openedEvent.calendarObjectId,
				openedEvent.recurrenceId ?? "",
			)
		: "";
	const newEvent = useCallback(() => {
		const now = new Date();
		const today = isoDate(now);
		const days = shown === "week" ? datesFrom(weekStart(date), 7) : [date];
		const day = days.includes(today) ? today : days[0];
		setOrigin(
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null,
		);
		if (openedEvent) closeToView();
		dispatch({
			type: "new-event",
			range: clickRange(day, now.getHours() * 60),
		});
	}, [shown, date, openedEvent, closeToView, setOrigin, dispatch]);
	usePageAction(
		useMemo(
			() => ({
				label: "New event",
				icon: Plus,
				onClick: holdsDraft ? focusTitle : newEvent,
				onReselect: holdsDraft ? focusTitle : undefined,
			}),
			[holdsDraft, focusTitle, newEvent],
		),
	);
	const weekNumber =
		shown === "week" || shown === "day"
			? isoWeek(shown === "week" ? weekStart(date) : date)
			: undefined;

	const list = useCalendars();
	const missedGuests = followUp.missed.map((send) => send.email);
	// One notice at a time, and the app's banner goes first. The one that can't be
	// closed comes last, so it holds nothing back.
	const notice =
		errors.length > 0 ? null : moves.banner ? (
			moves.banner
		) : followUp.missed.length > 0 ? (
			<div className="p-2">
				<CalendarInvitationsNotSent
					missed={missedGuests}
					onRetry={() => void followUp.retry()}
					reportHref={calendarEventReportHref(
						`Invitations not sent to ${missedGuests.join(", ")}`,
					)}
					onDismiss={() =>
						setSends((current) =>
							current.filter((send) => !followUp.missed.includes(send)),
						)
					}
				/>
			</div>
		) : followUp.checkError !== null ? (
			<div className="p-2">
				<CalendarLoadFailed
					title={`Couldn't check whether the messages to ${followUp.unchecked.join(", ")} went out`}
					error={followUp.checkError}
					onRetry={followUp.recheck}
					compact
				/>
			</div>
		) : null;

	const readError = error ?? freeTime.error;
	const body =
		list.error !== null && !list.isListed ? (
			<CalendarLoadFailed
				title="Couldn't load your calendars"
				error={list.error}
				onRetry={list.retry}
			/>
		) : readError ? (
			<CalendarLoadFailed
				title={FAILED_TITLE[view]}
				error={readError}
				onRetry={() => {
					retry();
					freeTime.refetch();
				}}
			/>
		) : isLoading || freeTime.isLoading ? (
			<div
				role="status"
				aria-label="Loading the calendar"
				className="flex h-full items-center justify-center"
			>
				<LoaderCircle className="size-6 animate-spin text-muted-foreground" />
			</div>
		) : (
			<CalendarViewContent />
		);

	return (
		<CalendarSessionContext.Provider value={sessionValue}>
			<CalendarView
				className="isolate h-full bg-background text-foreground"
				view={shown}
				views={isPhone ? PHONE_VIEWS : undefined}
				date={date}
				timeZone={deviceTimeZone()}
				density={density}
				events={events}
				tasks={tasks}
				free={freeTime.free}
				booked={freeTime.booked}
				freeIds={freeIds}
				draft={hidesDraft ? undefined : draft}
				colorByCalendarId={colorByCalendarId}
				calendars={calendars}
				selectedId={openedTask ?? selectedEventId}
				canMove={moves.canMove}
				onMoveEvent={moves.onMoveEvent}
				onSelectEvent={selectEvent}
				onSelectTask={openTask}
				onToggleTask={toggleTask}
				onClickSlot={(range) =>
					// A tap on a phone's hour grid picks nothing, since a finger
					// lands there to scroll. A day in the month is a target.
					takeGesture({
						type: isPhone && shown === "month" ? "range" : "click",
						range,
					})
				}
				onPickRange={pickRange}
				onOpenDay={zoomToDay}
				onChangeView={goToView}
				dayHref={dayHref}
			>
				{savedEvent !== "" && (
					<SavedEventFocus
						calendarObjectId={savedEvent}
						onFocused={savedFocused}
					/>
				)}
				<CalendarViewToolbar
					weekNumber={weekNumber}
					onPrev={() => goToDate(stepCalendarDate(date, shown, -1))}
					onNext={() => goToDate(stepCalendarDate(date, shown, 1))}
					onToday={goToToday}
					touch={isPhone}
					sidePane={
						isDesktop
							? undefined
							: {
									open: navOpen,
									onToggle: () => setOpenPanel(navOpen ? undefined : "nav"),
								}
					}
					trailing={
						<>
							{!isDesktop && <AddCalendarButton isPhone={isPhone} />}
							{!isPhone && (shown === "week" || shown === "day") && (
								<Tabs value={density} onValueChange={changeDensity}>
									<TabsList aria-label="Calendar density">
										<TabsTrigger value="comfortable">Detail</TabsTrigger>
										<TabsTrigger value="compact">Glance</TabsTrigger>
									</TabsList>
								</Tabs>
							)}
						</>
					}
				/>
				<div className="relative flex min-h-0 flex-1">
					{!(isPhone && hasDetail) && (
						<>
							{!isWriting && (
								<PendingSuggestions onChangeFirst={changeSuggestionFirst} />
							)}
							<div
								data-calendar-body=""
								className="flex min-h-0 min-w-0 flex-1 flex-col"
							>
								{notice}
								{isPhone && <AddCalendarLine />}
								{body}
							</div>
						</>
					)}
					{!hasDetail && detail}
					{session.mode === "quick" && (
						<CalendarQuickCreate
							session={session}
							dispatch={dispatch}
							onMoreOptions={moreOptions}
							onSaved={focusSaved}
							titleRef={titleRef}
							touch={isPhone}
						/>
					)}
					{hasDetail && (
						<aside
							aria-label="Event"
							className={
								isPhone
									? "min-h-0 min-w-0 flex-1"
									: "w-[26rem] shrink-0 border-l border-border"
							}
						>
							{detail}
						</aside>
					)}
				</div>
			</CalendarView>
			{moves.prompt}
			<DiscardDraftPrompt
				isOpen={waiting}
				onDiscard={() => dispatch({ type: "cancel" })}
				onKeep={stay}
			/>
			<SidePanel
				open={navOpen}
				onClose={closeNav}
				title="Calendars"
				phone="sheet"
			>
				<CalendarNavPane reveal={added} />
			</SidePanel>
			<AddCalendarPanel
				isBusyElsewhere={
					isWriting ||
					session.mode !== "idle" ||
					openedEvent !== undefined ||
					openedTask !== undefined
				}
				onAdded={setAdded}
			/>
		</CalendarSessionContext.Provider>
	);
}
