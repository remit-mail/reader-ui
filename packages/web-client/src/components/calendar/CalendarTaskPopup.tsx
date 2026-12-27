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
	type CalendarTaskNow,
	deviceTimeZone,
	isoOnClock,
	newTaskInputOf,
	type TaskDeleteOutcome,
	type TaskWriteOutcome,
	taskInputOf,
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

/**
 * Why a press did nothing. `changed` has the task as it is now, and `gone` what
 * became of a try to save the text as a new task.
 */
type Reason =
	| { kind: "changed"; now: RemitImapCalendarTaskResponse }
	| { kind: "gone"; newTask?: "unanswered" | { refused: string } }
	| { kind: "failed"; message: string };

interface Refusal {
	press: "save" | "delete" | "mark";
	/** The version it was sent over. */
	over: RemitImapCalendarTaskResponse;
	reason: Reason;
}

/** The task the address names, in a popup beside its chip. */
export function CalendarTaskPopup({
	calendarTaskId,
}: {
	calendarTaskId: string;
}) {
	const read = useCalendarTask(calendarTaskId);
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
	return <TaskGone />;
}

function TaskGone() {
	const { closeToView } = useCalendarNavigation();
	const headingId = useId();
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
	readAgain: () => Promise<CalendarTaskNow>;
}) {
	const { taskLists } = useCalendars();
	const { closeToView } = useCalendarNavigation();
	const { createTask, updateTask, deleteTask } = useCalendarTaskWrites();
	const headingId = useId();
	const failureRef = useRef<HTMLDivElement>(null);
	const [editing, setEditing] = useState<TaskEdit | null>(null);
	const [refusal, setRefusal] = useState<Refusal | undefined>();
	const [isBusy, setIsBusy] = useState(false);
	const { calendarTaskId } = task;
	const anchor = useCalendarChip(calendarTaskId);

	// An answer can come after the popup was closed, and then there's nothing to close.
	const isOpen = useRef(false);
	useEffect(() => {
		isOpen.current = true;
		return () => {
			isOpen.current = false;
		};
	}, []);

	useFocusBack(anchor);
	useHoldUpdates(editing !== null);

	useEffect(() => {
		if (refusal) failureRef.current?.focus();
	}, [refusal]);

	const showEditing = (next: TaskEdit | null) => {
		setRefusal(undefined);
		setEditing(next);
	};

	const reasonOf = async (
		outcome: Exclude<TaskWriteOutcome, { kind: "written" }>,
	): Promise<Reason> => {
		if (outcome.kind === "refused")
			return { kind: "failed", message: outcome.message };
		const reading = readAgain();
		// The calendar still has to lose it, but the answer is in already.
		if (outcome.kind === "gone") return { kind: "gone" };
		const now = await reading;
		if (now === "gone") return { kind: "gone" };
		if (now) return { kind: "changed", now };
		return {
			kind: "failed",
			message:
				"it has changed since you opened it, and the new version couldn't be read.",
		};
	};

	/**
	 * The choice under the form stays while it is carried out. Without it the card
	 * shrinks, and a quick second press lands on the calendar and closes the form.
	 */
	const start = () => {
		setIsBusy(true);
		setRefusal((current) =>
			current?.reason.kind === "failed" ? undefined : current,
		);
	};

	/** What the press led to, or undefined once its refusal is on the screen. */
	const settle = async (
		press: Refusal["press"],
		over: RemitImapCalendarTaskResponse,
		write: Promise<TaskWriteOutcome | TaskDeleteOutcome>,
		isDoneIn: (reason: Reason) => boolean,
	): Promise<{ task?: RemitImapCalendarTaskResponse } | undefined> => {
		start();
		const outcome = await write;
		if (outcome.kind === "written" || outcome.kind === "deleted") {
			setIsBusy(false);
			setRefusal(undefined);
			return outcome.kind === "written" ? { task: outcome.task } : {};
		}
		const reason = await reasonOf(outcome);
		setIsBusy(false);
		// An earlier try can have worked while its answer got lost.
		if (isDoneIn(reason)) {
			setRefusal(undefined);
			return reason.kind === "changed" ? { task: reason.now } : {};
		}
		setRefusal({ press, over, reason });
	};

	// Its retry keeps the version, because it sends the opposite of what that says.
	const mark = (over: RemitImapCalendarTaskResponse) => {
		const completed = !over.completed;
		void settle(
			"mark",
			over,
			updateTask(over, { completed }),
			(reason) =>
				reason.kind === "changed" && reason.now.completed === completed,
		);
	};

	const save = async (edit: TaskEdit) => {
		const { base, fields } = edit;
		setEditing(edit);
		const outcome = await settle(
			"save",
			base,
			updateTask(base, taskInputOf(fields)),
			(reason) =>
				reason.kind === "changed" && isSame(fieldsOf(reason.now), fields),
		);
		const stored = outcome?.task;
		if (!stored) return;
		// What was typed while the save ran is not saved yet, so that stays.
		setEditing(
			(current) =>
				current &&
				(current.fields === fields ? null : { ...current, base: stored }),
		);
	};

	const remove = async (over: RemitImapCalendarTaskResponse) => {
		const outcome = await settle(
			"delete",
			over,
			deleteTask(over),
			// A form that is open still holds what was typed.
			(reason) => reason.kind === "gone" && editing === null,
		);
		if (outcome && isOpen.current) closeToView();
	};

	/**
	 * The server makes a new task for each try, so there is no other one once this
	 * one may have worked.
	 */
	const saveAsNew = async ({ base, fields }: TaskEdit, refused: Refusal) => {
		start();
		const outcome = await createTask(newTaskInputOf(fields, base.calendarId));
		if (outcome.kind === "written") {
			if (isOpen.current) closeToView();
			return;
		}
		// The calendar shows it if it was saved after all.
		if (outcome.kind === "unanswered") void readAgain();
		setIsBusy(false);
		setRefusal({
			...refused,
			reason: {
				kind: "gone",
				newTask:
					outcome.kind === "unanswered"
						? "unanswered"
						: { refused: outcome.message },
			},
		});
	};

	const retry = ({ press, over }: Refusal) => {
		if (press === "mark") mark(over);
		// The form hides the task, so there it's the last version it showed.
		else if (press === "delete") void remove(editing ? over : task);
		else if (editing) void save(editing);
	};

	const failureOf = (refused: Refusal, message: string) => {
		const what = refused.press === "delete" ? "delete" : "save";
		const text = `Couldn't ${what} the task: ${message}`;
		return {
			text,
			reportHref: calendarEventReportHref(text),
			onRetry: () => retry(refused),
		};
	};

	const changedOf = (
		{ press, over }: Refusal,
		now: RemitImapCalendarTaskResponse,
	): CalendarTaskChanged => {
		const undone = {
			save: "what you typed isn't saved",
			delete: "it isn't deleted",
			mark: `it isn't marked ${over.completed ? "not done" : "done"}`,
		}[press];
		const isSave = press === "save" && editing !== null;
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
			onDeleteAnyway: press === "delete" ? () => void remove(now) : undefined,
			// A quick second press would delete a version nobody has read.
			isDeleteOff: press === "delete",
		};
	};

	const reason = refusal?.reason;
	if (reason?.kind === "gone" && editing === null) return <TaskGone />;

	const goneOf = (
		refused: Refusal,
		edit: TaskEdit,
		newTask: Extract<Reason, { kind: "gone" }>["newTask"],
	): CalendarTaskChanged => ({
		text:
			newTask === undefined
				? "This task was deleted or moved, so what you typed isn't saved."
				: newTask === "unanswered"
					? "It isn't known if the new task was saved. Check your calendar before you add it again."
					: `Couldn't save the new task: ${newTask.refused}`,
		onSaveAsNew:
			newTask === "unanswered"
				? undefined
				: () => void saveAsNew(edit, refused),
		onDiscardMine: closeToView,
		isDeleteOff: true,
	});

	const changed = (): CalendarTaskChanged | undefined => {
		if (refusal && reason?.kind === "changed")
			return changedOf(refusal, reason.now);
		if (refusal && reason?.kind === "gone" && editing)
			return goneOf(refusal, editing, reason.newTask);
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
				failure={
					refusal && reason?.kind === "failed"
						? failureOf(refusal, reason.message)
						: undefined
				}
				changed={changed()}
				failureRef={failureRef}
			/>
		</CalendarPopover>
	);
}
