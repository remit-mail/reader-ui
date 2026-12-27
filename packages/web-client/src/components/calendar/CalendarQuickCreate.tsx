import {
	CalendarPopover,
	CalendarQuickCreateCard,
	CalendarSheet,
	DRAFT_ID,
	type EventDraft,
	isSelectTarget,
	type QuickCreateMode,
	type QuickTaskFields,
	useCalendarChip,
} from "@remit/ui";
import {
	type Dispatch,
	type PointerEvent,
	type RefObject,
	useCallback,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import {
	anchorZoneFor,
	createInputFromDraft,
	deviceTimeZone,
	isoAtInZone,
	UNZONED_CALENDAR,
	useCalendarSenders,
	useCalendars,
	useCalendarTaskWrites,
	useCalendarWrites,
	useGuestSuggestions,
} from "../../hooks/calendar";
import type {
	DraftSession,
	SessionAction,
	SessionDraft,
} from "../../hooks/calendar/draft-session";
import { calendarEventReportHref } from "../../lib/calendar-report";
import {
	inlineLink,
	NavLink,
	useBackCloses,
	useOpenPanel,
} from "../../routing";
import { useCalendarSession } from "./CalendarSession";

/** What stays free between a new event's block and the sheet, in pixels. */
const BLOCK_GAP = 16;

export const NEW_EVENT_CONFLICT =
	"This calendar changed while you were writing. Press Save again.";

/** The session's draft as the editor and the write read it. */
export function eventDraftOf(draft: SessionDraft): EventDraft {
	return {
		title: draft.title,
		date: draft.range.date,
		startTime: draft.range.startTime,
		endDate: draft.range.endDate,
		endTime: draft.range.endTime,
		allDay: draft.range.allDay,
		calendarId: draft.calendarId,
		location: draft.location,
		guests: draft.guests,
		notes: "",
		repeat: "",
	};
}

export interface CalendarQuickCreateProps {
	session: Extract<DraftSession, { mode: "quick" }>;
	dispatch: Dispatch<SessionAction>;
	/** Carries the label of the field that had focus, so the sidebar can keep it. */
	onMoreOptions: (focusedLabel: string) => void;
	onSaved: (calendarObjectId: string) => void;
	titleRef: RefObject<HTMLInputElement | null>;
	/** On a phone the card sits in a sheet along the bottom. */
	touch?: boolean;
}

/**
 * The small popup on a new range. It sends nothing until Save, and a failure
 * keeps every field and says why.
 */
export function CalendarQuickCreate({
	session,
	dispatch,
	onMoreOptions,
	onSaved,
	titleRef,
	touch = false,
}: CalendarQuickCreateProps) {
	const headingId = useId();
	const failureRef = useRef<HTMLDivElement>(null);
	const [problem, setProblem] = useState("");
	const {
		calendars: all,
		isListed,
		taskLists,
		defaultCalendarId,
		timeZoneByCalendarId,
	} = useCalendars();
	const calendars = all.filter((calendar) => !calendar.readOnly);
	const { createEvent } = useCalendarWrites();
	const { createTask } = useCalendarTaskWrites();
	const { defaultSenderId } = useCalendarSenders();
	const [guestQuery, setGuestQuery] = useState("");
	const guestSuggestions = useGuestSuggestions(guestQuery);
	const calendarSession = useCalendarSession();
	const { draft } = session;
	const [mode, setMode] = useState<QuickCreateMode>("event");
	const [taskFields, setTaskFields] = useState<QuickTaskFields>({
		title: "",
		dueDate: "",
		dueTime: "",
		description: "",
		calendarId: "",
	});
	const switchMode = (next: QuickCreateMode) => {
		if (next === mode) return;
		setMode(next);
		if (next === "event") {
			dispatch({
				type: "change",
				draft: { ...draft, title: taskFields.title },
			});
			return;
		}
		setTaskFields((current) => ({
			...current,
			title: draft.title,
			dueDate: draft.range.date,
			dueTime: draft.range.allDay ? "" : draft.range.startTime,
			calendarId:
				current.calendarId === ""
					? (taskLists[0]?.id ?? "")
					: current.calendarId,
		}));
	};
	const fallbackCalendar =
		calendars.find((calendar) => calendar.id === defaultCalendarId)?.id ??
		calendars[0]?.id ??
		"";
	const organizerAccountId =
		defaultSenderId ??
		calendars.find((calendar) => calendar.id === draft.calendarId)?.accountId ??
		"";

	useEffect(() => {
		if (draft.calendarId !== "" || fallbackCalendar === "") return;
		dispatch({
			type: "change",
			draft: { ...draft, calendarId: fallbackCalendar },
		});
	}, [draft, fallbackCalendar, dispatch]);

	useEffect(() => {
		if (session.status === "failed") failureRef.current?.focus();
	}, [session.status]);

	const lastFocused = useRef<HTMLElement | null>(null);
	const sheetRef = useRef<HTMLDivElement>(null);
	// Add calendar opens over this sheet, once the calendars are there, and Back
	// closes what is on top.
	const isCovered = useOpenPanel() === "add-calendar" && isListed;
	useBackCloses(touch && !isCovered, () => {
		dispatch({ type: "cancel" });
		return true;
	});
	const rangeKey = `${draft.range.date}T${draft.range.startTime}/${draft.range.endDate}T${draft.range.endTime}`;
	const block = useCalendarChip(DRAFT_ID);
	const grid =
		block?.closest<HTMLElement>("[data-slot='scroll-area-viewport']") ?? null;
	// The grid ends at midnight, so the evening clears the sheet only with room
	// below it, as much as the sheet covers.
	useEffect(() => {
		const sheet = sheetRef.current;
		if (!sheet || !grid) return;
		const makeRoom = () => {
			const covered =
				grid.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top;
			grid.style.paddingBottom = `${Math.max(0, covered + BLOCK_GAP)}px`;
		};
		makeRoom();
		const resized = new ResizeObserver(makeRoom);
		resized.observe(sheet);
		return () => {
			resized.disconnect();
			grid.style.paddingBottom = "";
		};
	}, [grid]);
	useEffect(() => {
		const sheet = sheetRef.current;
		if (rangeKey === "" || !sheet || !block || !grid) return;
		const { top, bottom } = block.getBoundingClientRect();
		const under = bottom + BLOCK_GAP - sheet.getBoundingClientRect().top;
		const above = top - BLOCK_GAP - grid.getBoundingClientRect().top;
		if (under > 0) grid.scrollTop += under;
		else if (above < 0) grid.scrollTop += above;
	}, [rangeKey, block, grid]);
	// A ref, because the popover mounts the card after this component's effects.
	const cardRef = useCallback(
		(card: HTMLDivElement) => {
			const remember = (event: FocusEvent) => {
				if (
					event.target instanceof HTMLElement &&
					(event.target instanceof HTMLInputElement ||
						isSelectTarget(event.target))
				)
					lastFocused.current = event.target;
			};
			card.addEventListener("focusin", remember);
			titleRef.current?.focus();
			return () => card.removeEventListener("focusin", remember);
		},
		[titleRef],
	);
	useEffect(() => {
		const field = lastFocused.current;
		if (rangeKey === "" || !field || document.activeElement === field) return;
		field.focus();
	}, [rangeKey]);

	const saveTask = () => {
		if (taskFields.title.trim() === "") {
			setProblem("Give the task a title before saving it.");
			titleRef.current?.focus();
			return;
		}
		setProblem("");
		dispatch({ type: "save" });
		const clock = deviceTimeZone();
		const allDay = taskFields.dueTime === "";
		void createTask({
			calendarId: taskFields.calendarId,
			summary: taskFields.title.trim(),
			description: taskFields.description,
			allDay,
			due: allDay
				? taskFields.dueDate
				: isoAtInZone(taskFields.dueDate, taskFields.dueTime, clock),
			...(allDay ? {} : { timeZone: anchorZoneFor(UNZONED_CALENDAR) }),
		}).then((outcome) => {
			if (outcome.kind === "written") {
				dispatch({ type: "saved" });
				return;
			}
			dispatch({
				type: "save-failed",
				problem: `Couldn't save the task: ${outcome.message}`,
			});
		});
	};

	const save = () => {
		if (mode === "task") {
			saveTask();
			return;
		}
		const built = createInputFromDraft(
			eventDraftOf(draft),
			{
				clock: deviceTimeZone(),
				anchor: anchorZoneFor(
					timeZoneByCalendarId[draft.calendarId] ?? UNZONED_CALENDAR,
				),
			},
			organizerAccountId,
		);
		if (!built.ok) {
			setProblem(built.problem);
			titleRef.current?.focus();
			return;
		}
		setProblem("");
		dispatch({ type: "save" });
		void createEvent({ ...built.input, eventId: draft.eventId }).then(
			(outcome) => {
				if (outcome.kind === "created") {
					dispatch({ type: "saved" });
					calendarSession.trackSends(outcome.sends);
					onSaved(outcome.calendarObjectId);
					return;
				}
				dispatch({
					type: "save-failed",
					problem:
						outcome.kind === "conflict"
							? NEW_EVENT_CONFLICT
							: `Couldn't save this event: ${outcome.message}`,
				});
			},
		);
	};

	const card = (dragHandle?: {
		onPointerDown: (event: PointerEvent<HTMLElement>) => void;
	}) => (
		<div ref={cardRef} onInput={() => dispatch({ type: "typed" })}>
			<CalendarQuickCreateCard
				headingId={headingId}
				mode={mode}
				onMode={switchMode}
				fields={draft}
				taskFields={taskFields}
				onTaskChange={setTaskFields}
				calendars={calendars}
				taskLists={taskLists}
				guestSuggestions={guestSuggestions.suggestions}
				guestSuggestionsPending={guestSuggestions.pending}
				onGuestQuery={setGuestQuery}
				onChange={(fields) => dispatch({ type: "change", draft: fields })}
				onSave={save}
				onMoreOptions={() =>
					onMoreOptions(lastFocused.current?.getAttribute("aria-label") ?? "")
				}
				onClose={() => dispatch({ type: "cancel" })}
				saving={session.status === "saving"}
				problem={problem}
				failure={
					session.status === "failed"
						? {
								text: session.problem,
								reportHref: calendarEventReportHref(session.problem),
								onRetry: save,
							}
						: undefined
				}
				failureRef={failureRef}
				titleRef={titleRef}
				settingsLink={
					<NavLink to="/settings/calendars" className={inlineLink}>
						Calendar settings
					</NavLink>
				}
				dragHandle={dragHandle}
				touch={touch}
			/>
		</div>
	);

	if (touch)
		// Out of the calendar's own layer, which would keep it under the tab bar.
		return createPortal(
			<CalendarSheet
				labelledBy={headingId}
				onDismiss={() => dispatch({ type: "cancel" })}
				sheetRef={sheetRef}
			>
				{card()}
			</CalendarSheet>,
			document.body,
		);

	return (
		<CalendarPopover
			anchor={block}
			anchorKey={rangeKey}
			labelledBy={headingId}
			wrapTab
			header={(handle) => card(handle)}
		>
			{null}
		</CalendarPopover>
	);
}
