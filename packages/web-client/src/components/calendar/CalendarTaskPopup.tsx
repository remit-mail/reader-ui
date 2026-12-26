import type { RemitImapCalendarTaskResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	type CalendarFailure,
	CalendarPopover,
	type CalendarTaskFields,
	CalendarTaskPopupCard,
	useCalendarChip,
} from "@remit/ui";
import { useEffect, useId, useRef, useState } from "react";
import {
	deviceTimeZone,
	isoAtInZone,
	isoOnClock,
	type TaskWriteOutcome,
	useCalendars,
	useCalendarTask,
	useCalendarTaskWrites,
} from "../../hooks/calendar";
import { calendarEventReportHref } from "../../lib/calendar-report";
import { useCalendarNavigation } from "../../routing";
import { CalendarLoadFailed } from "./CalendarLoadFailed";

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

/** The task the address names, in a popup beside its chip. */
export function CalendarTaskPopup({
	calendarTaskId,
}: {
	calendarTaskId: string;
}) {
	const read = useCalendarTask(calendarTaskId);
	const { closeToView } = useCalendarNavigation();
	const headingId = useId();
	const closeRef = useRef<HTMLButtonElement>(null);
	const gone = read.kind === "gone";

	useEffect(() => {
		if (gone) closeRef.current?.focus();
	}, [gone]);

	if (read.kind === "loading") return null;
	if (read.kind === "found")
		return <OpenTask key={calendarTaskId} task={read.task} />;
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
					ref={closeRef}
					onClick={closeToView}
					className="self-end"
				>
					Close
				</Button>
			</div>
		</CalendarPopover>
	);
}

function OpenTask({ task }: { task: RemitImapCalendarTaskResponse }) {
	const { taskLists } = useCalendars();
	const { closeToView } = useCalendarNavigation();
	const { updateTask, deleteTask, isWriting } = useCalendarTaskWrites();
	const headingId = useId();
	const headingRef = useRef<HTMLHeadingElement>(null);
	const failureRef = useRef<HTMLDivElement>(null);
	const [editing, setEditing] = useState<CalendarTaskFields | null>(null);
	// Without a retry of its own it is the form's, which sends what that holds.
	const [failure, setFailure] = useState<
		(Omit<CalendarFailure, "onRetry"> & { retry?: () => void }) | undefined
	>();
	const { calendarTaskId } = task;
	const anchor = useCalendarChip(calendarTaskId);

	useEffect(() => {
		headingRef.current?.focus();
	}, []);

	useEffect(() => {
		if (failure) failureRef.current?.focus();
	}, [failure]);

	const clock = deviceTimeZone();
	const shownDue = task.allDay ? task.due : isoOnClock(task.due, clock);
	const fields: CalendarTaskFields = {
		title: task.summary,
		dueDate: shownDue.slice(0, 10),
		dueTime: task.allDay ? "" : shownDue.slice(11, 16),
		description: task.description,
	};

	const showEditing = (next: CalendarTaskFields | null) => {
		setFailure(undefined);
		setEditing(next);
	};

	const settle =
		(onWritten: () => void, retry?: () => void) =>
		(outcome: TaskWriteOutcome) => {
			if (outcome.kind === "written") {
				onWritten();
				return;
			}
			const text = `Couldn't save the task: ${outcome.message}`;
			setFailure({ text, reportHref: calendarEventReportHref(text), retry });
		};

	const toggle = () => {
		setFailure(undefined);
		void updateTask(task, { completed: !task.completed }).then(
			settle(() => {}, toggle),
		);
	};

	const save = () => {
		if (editing === null) return;
		setFailure(undefined);
		void updateTask(task, {
			summary: editing.title,
			description: editing.description,
			allDay: editing.dueTime === "",
			due:
				editing.dueTime === ""
					? editing.dueDate
					: isoAtInZone(editing.dueDate, editing.dueTime, clock),
		}).then(
			// What was typed while the save ran is not saved yet, so that stays.
			settle(() =>
				setEditing((current) => (current === editing ? null : current)),
			),
		);
	};

	const remove = () => {
		setFailure(undefined);
		void deleteTask(task).then(settle(closeToView, remove));
	};

	return (
		<CalendarPopover
			anchor={anchor}
			anchorKey={`${calendarTaskId}:${anchor ? "chip" : "none"}`}
			labelledBy={headingId}
		>
			<CalendarTaskPopupCard
				headingId={headingId}
				headingRef={headingRef}
				fields={fields}
				dueText={dueText(shownDue, task.allDay)}
				listName={
					taskLists.find((list) => list.id === task.calendarId)?.name ?? "Tasks"
				}
				completed={task.completed}
				editing={editing}
				onEdit={() => showEditing(fields)}
				onChange={setEditing}
				onCancel={() => showEditing(null)}
				onToggle={toggle}
				onSave={save}
				onDelete={remove}
				onClose={closeToView}
				busy={isWriting}
				failure={failure && { ...failure, onRetry: failure.retry ?? save }}
				failureRef={failureRef}
			/>
		</CalendarPopover>
	);
}
