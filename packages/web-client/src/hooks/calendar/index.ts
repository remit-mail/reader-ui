/**
 * What every calendar surface reads and writes, in one module.
 *
 * The grid, the reading pane and the agenda all ask the same questions, so
 * they ask them through the same hooks: one window is fetched once however many
 * of them are on screen, and a write invalidates what all of them are showing.
 */
export {
	agendaWindows,
	busySpansByDate,
	freeStretchesByDate,
} from "./agenda-window";
export {
	attendeesOfDraft,
	type CreateInput,
	createInputFromDraft,
	type DraftRefusal,
	type DraftZones,
	draftFromEvent,
	emptyDraft,
	patchFromDrafts,
	type UpdatePatch,
} from "./draft";
export {
	anchorZoneFor,
	type CalendarInstanceRef,
	type CalendarJump,
	calendarInstanceId,
	calendarJumpOf,
	deviceTimeZone,
	isDrawnInstance,
	readCalendarInstanceId,
	rsvpOfParticipation,
	seriesOccurrenceOf,
	toCalendarDescriptor,
	toCalendarEventData,
	UNZONED_CALENDAR,
} from "./instance";
export { moveRule, rruleFromText, textFromRrule } from "./recurrence-rule";
export {
	type CalendarResourceText,
	rruleFromIcalData,
	storedAnchorZone,
	textFromIcalData,
} from "./resource";
export {
	type CalendarSelection,
	selectCalendarIds,
	useCalendarSelection,
	useDrawnEvents,
} from "./selection";
export {
	type AcceptEditedInput,
	acceptEditedInputFromDrafts,
	draftFromSuggestion,
} from "./suggestion-draft";
export { type AgendaFreeTime, useAgendaFreeTime } from "./useAgendaFreeTime";
export {
	type CalendarChangeAnswer,
	type CalendarChangeOutcome,
	type OpenCalendarChangesResult,
	useOpenCalendarChanges,
	useResolveCalendarChange,
} from "./useCalendarChanges";
export {
	type CalendarCollectionOutcome,
	type CalendarCollectionWrites,
	useCalendarCollectionWrites,
} from "./useCalendarCollectionWrites";
export {
	type CalendarEventResource,
	useCalendarEvent,
} from "./useCalendarEvent";
export {
	CALENDAR_WINDOW_STALE_TIME,
	type CalendarEventWindowRequest,
	type CalendarEventWindowResult,
	useCalendarEventWeeks,
	useCalendarEventWindow,
	usePrefetchAdjacentWindows,
} from "./useCalendarEvents";
export {
	type CalendarFreeBusyResult,
	useCalendarFreeBusyWeeks,
} from "./useCalendarFreeBusy";
export { type CalendarJumpSearch, useCalendarJump } from "./useCalendarJump";
export {
	type CalendarSenders,
	type SendsFollowUp,
	useCalendarSenders,
	useGuestSuggestions,
	useSendsFollowUp,
} from "./useCalendarScheduling";
export {
	type CalendarSuggestionAnswers,
	type CalendarSuggestionsResult,
	type PendingCalendarSuggestionResult,
	type SuggestionAnswer,
	useCalendarSuggestionAnswers,
	useMessageCalendarSuggestions,
	usePendingCalendarSuggestion,
	usePendingCalendarSuggestions,
} from "./useCalendarSuggestions";
export { type CalendarsResult, useCalendars } from "./useCalendars";
export {
	type CalendarTaskRead,
	type TaskWriteOutcome,
	toTaskData,
	useCalendarTask,
	useCalendarTasks,
	useCalendarTaskWrites,
} from "./useCalendarTasks";
export {
	type CalendarCreateOutcome,
	type CalendarWriteOutcome,
	type CalendarWrites,
	type ScopedWrite,
	useCalendarWrites,
	useInvalidateCalendarReads,
} from "./useCalendarWrites";
export { useDraftClashes } from "./useDraftClashes";
export { type MoveEvent, useMoveEvent } from "./useMoveEvent";
export {
	addDays,
	type CalendarWindow,
	calendarWindow,
	calendarWindowOfDays,
	isoAt,
	isoAtInZone,
	isoOnClock,
	startOfDay,
} from "./window";
