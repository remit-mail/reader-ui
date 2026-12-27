/**
 * Tasks: read for the window on screen, drawn on their due day, and written
 * one at a time. A task lives in a task list (a `VtodoOnly` collection), never
 * in an event calendar, and is drawn on every view whatever calendars are ticked.
 */
import {
	calendarTaskDetailOperationsDeleteCalendarTaskMutation,
	calendarTaskDetailOperationsGetCalendarTaskOptions,
	calendarTaskDetailOperationsUpdateCalendarTaskMutation,
	calendarTaskOperationsCreateCalendarTaskMutation,
	calendarTaskOperationsListCalendarTasksOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapCalendarTaskResponse,
	RemitImapCreateCalendarTaskInput,
	RemitImapUpdateCalendarTaskInput,
} from "@remit/api-http-client/types.gen.ts";
import type { CalendarTaskData, CalendarTaskFields } from "@remit/ui";
import { formatErrorMessage } from "@remit/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { getErrorStatus, mayHaveHappened } from "../../lib/error-classifier";
import { anchorZoneFor, deviceTimeZone, UNZONED_CALENDAR } from "./instance";
import { useInvalidateCalendarReads } from "./useCalendarWrites";
import { type CalendarWindow, isoAtInZone } from "./window";

/** A task as the grid draws it, on its due day. */
export const toTaskData = (
	task: RemitImapCalendarTaskResponse,
): CalendarTaskData => ({
	calendarTaskId: task.calendarTaskId,
	calendarId: task.calendarId,
	title: task.summary,
	due: task.allDay ? task.due.slice(0, 10) : task.dueAt,
	allDay: task.allDay,
	completed: task.completed,
});

/** What the form of a task holds, as the server takes it. */
export const taskInputOf = (fields: CalendarTaskFields) => {
	const allDay = fields.dueTime === "";
	return {
		summary: fields.title,
		description: fields.description,
		allDay,
		due: allDay
			? fields.dueDate
			: isoAtInZone(fields.dueDate, fields.dueTime, deviceTimeZone()),
	};
};

export const newTaskInputOf = (
	fields: CalendarTaskFields,
	calendarId: string,
): RemitImapCreateCalendarTaskInput => {
	const input = taskInputOf(fields);
	return {
		...input,
		calendarId,
		summary: input.summary.trim(),
		...(input.allDay ? {} : { timeZone: anchorZoneFor(UNZONED_CALENDAR) }),
	};
};

export function useCalendarTasks(window: CalendarWindow, enabled = true) {
	const { data, error, refetch } = useQuery({
		...calendarTaskOperationsListCalendarTasksOptions({
			query: { from: window.from, to: window.to },
		}),
		enabled,
	});
	const tasks = useMemo(() => data?.items ?? [], [data?.items]);
	return { tasks, error, refetch };
}

/** The task as it is stored now, or undefined when it can't be read. */
export type CalendarTaskNow =
	| RemitImapCalendarTaskResponse
	| "gone"
	| undefined;

export type CalendarTaskRead =
	| { kind: "loading" }
	| {
			kind: "found";
			task: RemitImapCalendarTaskResponse;
			readAgain: () => Promise<CalendarTaskNow>;
	  }
	| { kind: "gone" }
	| { kind: "failed"; error: unknown; retry: () => void };

/** One task by its id, the way the popup opens it from the address. */
export function useCalendarTask(calendarTaskId: string): CalendarTaskRead {
	const invalidate = useInvalidateCalendarReads();
	const { data, error, refetch } = useQuery({
		...calendarTaskDetailOperationsGetCalendarTaskOptions({
			path: { calendarTaskId },
		}),
		retry: false,
	});
	if (data)
		return {
			kind: "found",
			task: data,
			readAgain: async () => {
				// The grid draws the older version too, and this read is one of those.
				invalidate();
				const read = await refetch({ cancelRefetch: false });
				if (!read.isError) return read.data;
				return getErrorStatus(read.error) === 404 ? "gone" : undefined;
			},
		};
	if (error === null) return { kind: "loading" };
	if (getErrorStatus(error) === 404) return { kind: "gone" };
	return {
		kind: "failed",
		error,
		retry: () => {
			void refetch();
		},
	};
}

interface TaskRefused {
	kind: "refused";
	message: string;
}

/** The task changed elsewhere, or is no longer there, so the same write fails again. */
export type TaskOutdated = { kind: "conflict" } | { kind: "gone" };

interface TaskWritten {
	kind: "written";
	task: RemitImapCalendarTaskResponse;
}

/** `unanswered`: the task may be made, and another try would make a second one. */
export type TaskCreateOutcome =
	| TaskWritten
	| TaskRefused
	| { kind: "unanswered"; message: string };

export type TaskWriteOutcome = TaskWritten | TaskOutdated | TaskRefused;

export type TaskDeleteOutcome =
	| { kind: "deleted" }
	| TaskOutdated
	| TaskRefused;

const refused = (error: unknown): TaskRefused => ({
	kind: "refused",
	message: formatErrorMessage(error),
});

const outdatedOrRefused = (error: unknown): TaskOutdated | TaskRefused => {
	const status = getErrorStatus(error);
	if (status === 412) return { kind: "conflict" };
	if (status === 404) return { kind: "gone" };
	return refused(error);
};

type TaskRef = Pick<
	RemitImapCalendarTaskResponse,
	"calendarTaskId" | "calendarId" | "etag"
>;

export function useCalendarTaskWrites() {
	const queryClient = useQueryClient();
	const invalidate = useInvalidateCalendarReads();
	const create = useMutation({
		...calendarTaskOperationsCreateCalendarTaskMutation(),
		// Without an answer the task can still be there.
		onSettled: invalidate,
	});
	const update = useMutation({
		...calendarTaskDetailOperationsUpdateCalendarTaskMutation(),
		onSuccess: (task) => {
			// The next write is built on this version, so it can't wait for a read.
			queryClient.setQueryData(
				calendarTaskDetailOperationsGetCalendarTaskOptions({
					path: { calendarTaskId: task.calendarTaskId },
				}).queryKey,
				task,
			);
			invalidate();
		},
	});
	const remove = useMutation({
		...calendarTaskDetailOperationsDeleteCalendarTaskMutation(),
		onSuccess: invalidate,
	});

	const createTask = useCallback(
		(input: RemitImapCreateCalendarTaskInput) =>
			create
				.mutateAsync({ body: input })
				.then((task): TaskCreateOutcome => ({ kind: "written", task }))
				.catch(
					(error): TaskCreateOutcome => ({
						kind: mayHaveHappened(error) ? "unanswered" : "refused",
						message: formatErrorMessage(error),
					}),
				),
		[create],
	);
	const updateTask = useCallback(
		(task: TaskRef, patch: RemitImapUpdateCalendarTaskInput) =>
			update
				.mutateAsync({
					path: { calendarTaskId: task.calendarTaskId },
					query: { calendarId: task.calendarId },
					headers: { "If-Match": task.etag },
					body: patch,
				})
				.then((task): TaskWriteOutcome => ({ kind: "written", task }))
				.catch(outdatedOrRefused),
		[update],
	);
	const deleteTask = useCallback(
		(task: TaskRef) =>
			remove
				.mutateAsync({
					path: { calendarTaskId: task.calendarTaskId },
					query: { calendarId: task.calendarId },
					headers: { "If-Match": task.etag },
				})
				.then((): TaskDeleteOutcome => ({ kind: "deleted" }))
				.catch(outdatedOrRefused),
		[remove],
	);
	return {
		createTask,
		updateTask,
		deleteTask,
		isWriting: create.isPending || update.isPending || remove.isPending,
	};
}
