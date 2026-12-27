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
import type { CalendarTaskData } from "@remit/ui";
import { formatErrorMessage } from "@remit/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { getErrorStatus } from "../../lib/error-classifier";
import { useInvalidateCalendarReads } from "./useCalendarWrites";
import type { CalendarWindow } from "./window";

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

export type CalendarTaskRead =
	| { kind: "loading" }
	| {
			kind: "found";
			task: RemitImapCalendarTaskResponse;
			/** The task as it is stored now, or undefined when it can't be read. */
			readAgain: () => Promise<RemitImapCalendarTaskResponse | undefined>;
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
				// The grid draws the older version too.
				invalidate();
				const read = await refetch();
				return read.isError ? undefined : read.data;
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

/** On a conflict the task changed elsewhere, so the same write fails again. */
interface TaskRefusal {
	kind: "refused";
	message: string;
	conflict: boolean;
}

export type TaskWriteOutcome =
	| { kind: "written"; task: RemitImapCalendarTaskResponse }
	| TaskRefusal;

export type TaskDeleteOutcome = { kind: "deleted" } | TaskRefusal;

const refused = (error: unknown): TaskRefusal => {
	const conflict = getErrorStatus(error) === 412;
	return {
		kind: "refused",
		conflict,
		message: conflict
			? "it has changed since you opened it, and the new version couldn't be read."
			: formatErrorMessage(error),
	};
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
		onSuccess: invalidate,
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
				.then((task): TaskWriteOutcome => ({ kind: "written", task }))
				.catch(refused),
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
				.catch(refused),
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
				.catch(refused),
		[remove],
	);
	return {
		createTask,
		updateTask,
		deleteTask,
		isWriting: create.isPending || update.isPending || remove.isPending,
	};
}
