import type { RemitImapCalendarTaskResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	CalendarPopover,
	type CalendarTaskChanged,
	type CalendarTaskFields,
	CalendarTaskPopupCard,
	useCalendarChip,
} from "@remit/ui";
import { useEffect, useId, useRef, useState } from "react";
import {
	deviceTimeZone,
	isoAtInZone,
	isoOnClock,
	type TaskDeleteOutcome,
	type TaskWriteOutcome,
	useCalendars,
	useCalendarTask,
	useCalendarTaskWrites,
} from "../../hooks/calendar";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import { calendarEventReportHref } from "../../lib/calendar-report";
import { useCalendarNavigation } from "../../routing";
import { CalendarLoadFailed } from "./CalendarLoadFailed";
import { focusOnMount, useFocusBack } from "./card-focus";

const dueText = (due: string, allDay: boolean): string => {
	const date = new Date(`${due.slice(0, 10)}T00:00:00Z`);
	const day = new Intl.DateTimeFormat(undefined, {
		weekday: "long",
		day: "numeric",
		month: "long",
		timeZone: "UTC",
	}).format(date);
	return allDay ? `Due ${day}` : `Due ${day} · ${due.slice(11, 16)}`;
};

const shownDue = ({ allDay, due }: RemitImapCalendarTaskResponse): string =>
	allDay ? due : isoOnClock(due, deviceTimeZone());

const dueOf = (task: RemitImapCalendarTaskResponse): string =>
	dueText(shownDue(task), task.allDay);

const fieldsOf = (task: RemitImapCalendarTaskResponse): CalendarTaskFields => ({
	title: task.summary,
	dueDate: shownDue(task).slice(0, 10),
	dueTime: task.allDay ? "" : shownDue(task).slice(11, 16),
	description: task.description,
});

const isSame = (one: CalendarTaskFields, other: CalendarTaskFields): boolean =>
	one.title === other.title &&
	one.dueDate === other.dueDate &&
	one.dueTime === other.dueTime &&
	one.description === other.description;

interface TaskEdit {
	/** The version the person started from, or chose to put theirs over. */
	base: RemitImapCalendarTaskResponse;
	fields: CalendarTaskFields;
}

interface Refusal {
	press: "save" | "delete" | "mark";
	/** The version it was sent over. */
	over: RemitImapCalendarTaskResponse;
	message: string;
	/** The task as it is now, when it changed since `over`. */
	now?: RemitImapCalendarTaskResponse;
}

/** The task the address names, in a popup beside its chip. */
export function CalendarTaskPopup({
	calendarTaskId,
}: {
	calendarTaskId: string;
}) {
	const read = useCalendarTask(calendarTaskId);
	const { closeToView } = useCalendarNavigation();
	const headingId = useId();

	if (read.kind === "loading") return null;
	if (read.kind === "found")
		return (
			<OpenTask
				key={calendarTaskId}
				task={read.task}
				readAgain={read.readAgain}
			/>
		);
	if (read.kind === "failed")
		return (
			<CalendarPopover anchor={null} anchorKey="failed" labelledBy={headingId}>
				<div id={headingId} className="p-4">
					<CalendarLoadFailed
						title="Couldn't open this task"
						error={read.error}
						onRetry={read.retry}
						compact
					/>
				</div>
			</CalendarPopover>
		);
	return (
		<CalendarPopover anchor={null} anchorKey="gone" labelledBy={headingId}>
			<div className="flex flex-col gap-3 p-4">
				<h2 id={headingId} className="text-sm font-medium text-foreground">
					This task was deleted or moved
				</h2>
				<Button
					variant="outline"
					ref={focusOnMount}
					onClick={closeToView}
					className="self-end"
				>
					Close
				</Button>
			</div>
		</CalendarPopover>
	);
}

function OpenTask({
	task,
	readAgain,
}: {
	task: RemitImapCalendarTaskResponse;
	readAgain: () => Promise<RemitImapCalendarTaskResponse | undefined>;
}) {
	const { taskLists } = useCalendars();
	const { closeToView } = useCalendarNavigation();
	const { updateTask, deleteTask } = useCalendarTaskWrites();
	const headingId = useId();
	const failureRef = useRef<HTMLDivElement>(null);
	const [editing, setEditing] = useState<TaskEdit | null>(null);
	const [refusal, setRefusal] = useState<Refusal | undefined>();
	const [isBusy, setIsBusy] = useState(false);
	const { calendarTaskId } = task;
	const anchor = useCalendarChip(calendarTaskId);

	useFocusBack(anchor);
	useHoldUpdates(editing !== null);

	useEffect(() => {
		if (refusal) failureRef.current?.focus();
	}, [refusal]);

	const showEditing = (next: TaskEdit | null) => {
		setRefusal(undefined);
		setEditing(next);
	};

	/** What the press led to, or undefined once its refusal is on the screen. */
	const settle = async (
		press: Refusal["press"],
		over: RemitImapCalendarTaskResponse,
		write: Promise<TaskWriteOutcome | TaskDeleteOutcome>,
		isDoneIn: (now: RemitImapCalendarTaskResponse) => boolean,
	): Promise<TaskWriteOutcome | TaskDeleteOutcome | undefined> => {
		setRefusal(undefined);
		setIsBusy(true);
		const outcome = await write;
		const now =
			outcome.kind === "refused" && outcome.conflict
				? await readAgain()
				: undefined;
		setIsBusy(false);
		if (outcome.kind !== "refused") return outcome;
		// An earlier try can have worked while its answer got lost.
		if (now && isDoneIn(now)) return { kind: "written", task: now };
		setRefusal({ press, over, message: outcome.message, now });
	};

	// Its retry keeps the version, because it sends the opposite of what that says.
	const mark = (over: RemitImapCalendarTaskResponse) => {
		const completed = !over.completed;
		void settle(
			"mark",
			over,
			updateTask(over, { completed }),
			(now) => now.completed === completed,
		);
	};

	const save = async (edit: TaskEdit) => {
		const { base, fields } = edit;
		setEditing(edit);
		const outcome = await settle(
			"save",
			base,
			updateTask(base, {
				summary: fields.title,
				description: fields.description,
				allDay: fields.dueTime === "",
				due:
					fields.dueTime === ""
						? fields.dueDate
						: isoAtInZone(fields.dueDate, fields.dueTime, deviceTimeZone()),
			}),
			(now) => isSame(fieldsOf(now), fields),
		);
		if (outcome?.kind !== "written") return;
		// What was typed while the save ran is not saved yet, so that stays.
		setEditing(
			(current) =>
				current &&
				(current.fields === fields ? null : { ...current, base: outcome.task }),
		);
	};

	const remove = async (over: RemitImapCalendarTaskResponse) => {
		const outcome = await settle("delete", over, deleteTask(over), () => false);
		if (outcome) closeToView();
	};

	const retry = ({ press, over, now }: Refusal) => {
		if (press === "mark") mark(over);
		// The form hides the task, so there it's the last version it showed.
		else if (press === "delete") void remove(editing ? (now ?? over) : task);
		else if (editing) void save(editing);
	};

	const failureOf = (refused: Refusal) => {
		const what = refused.press === "delete" ? "delete" : "save";
		const text = `Couldn't ${what} the task: ${refused.message}`;
		return {
			text,
			reportHref: calendarEventReportHref(text),
			onRetry: () => retry(refused),
		};
	};

	const changedOf = (
		refused: Refusal,
		now: RemitImapCalendarTaskResponse,
	): CalendarTaskChanged => {
		const undone = {
			save: "what you typed isn't saved",
			delete: "it isn't deleted",
			mark: `it isn't marked ${refused.over.completed ? "not done" : "done"}`,
		}[refused.press];
		const isSave = refused.press === "save" && editing !== null;
		return {
			text: `This task has changed since you opened it, so ${undone}. This is how it is now.`,
			version: editing
				? {
						title: now.summary,
						description: now.description,
						dueText: dueOf(now),
						completed: now.completed,
					}
				: undefined,
			onSaveMine: isSave
				? () => void save({ ...editing, base: now })
				: undefined,
			onDiscardMine: isSave ? () => showEditing(null) : undefined,
			// Mark done stands right below, for the task as it is now.
			onRetry: refused.press === "delete" ? () => retry(refused) : undefined,
		};
	};

	return (
		<CalendarPopover
			anchor={anchor}
			anchorKey={`${calendarTaskId}:${anchor ? "chip" : "none"}`}
			labelledBy={headingId}
		>
			<CalendarTaskPopupCard
				headingId={headingId}
				headingRef={focusOnMount}
				fields={fieldsOf(task)}
				dueText={dueOf(task)}
				listName={
					taskLists.find((list) => list.id === task.calendarId)?.name ?? "Tasks"
				}
				completed={task.completed}
				editing={editing?.fields ?? null}
				onEdit={() => showEditing({ base: task, fields: fieldsOf(task) })}
				onChange={(fields) =>
					setEditing((current) => current && { ...current, fields })
				}
				onCancel={() => showEditing(null)}
				onToggle={() => mark(task)}
				onSave={() => editing && void save(editing)}
				onDelete={() => void remove(editing?.base ?? task)}
				onClose={closeToView}
				busy={isBusy}
				failure={refusal && !refusal.now ? failureOf(refusal) : undefined}
				changed={refusal?.now && changedOf(refusal, refusal.now)}
				failureRef={failureRef}
			/>
		</CalendarPopover>
	);
}
