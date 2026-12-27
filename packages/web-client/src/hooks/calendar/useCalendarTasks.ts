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
	calendarTaskOperationsListCalendarTasksQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	CalendarTaskOperationsListCalendarTasksResponse,
	RemitImapCalendarTaskResponse,
	RemitImapCreateCalendarTaskInput,
	RemitImapUpdateCalendarTaskInput,
} from "@remit/api-http-client/types.gen.ts";
import type { CalendarTaskData } from "@remit/ui";
import { formatErrorMessage } from "@remit/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useErrorBanners } from "../../components/ui/error-banner-context";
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
	const { from, to } = window;
	const queryClient = useQueryClient();
	const { data, error, refetch } = useQuery({
		...calendarTaskOperationsListCalendarTasksOptions({ query: { from, to } }),
		enabled,
	});
	const tasks = useMemo(() => data?.items ?? [], [data?.items]);
	/** A task as it was answered last, also when that isn't drawn yet. */
	const storedTask = useCallback(
		(calendarTaskId: string) =>
			queryClient
				.getQueryData<CalendarTaskOperationsListCalendarTasksResponse>(
					calendarTaskOperationsListCalendarTasksQueryKey({
						query: { from, to },
					}),
				)
				?.items.find((task) => task.calendarTaskId === calendarTaskId),
		[queryClient, from, to],
	);
	return { tasks, storedTask, error, refetch };
}

export type CalendarTaskRead =
	| { kind: "loading" }
	| { kind: "found"; task: RemitImapCalendarTaskResponse }
	| { kind: "gone" }
	| { kind: "failed"; error: unknown; retry: () => void };

/** One task by its id, the way the popup opens it from the address. */
export function useCalendarTask(calendarTaskId: string): CalendarTaskRead {
	const { data, error, refetch } = useQuery({
		...calendarTaskDetailOperationsGetCalendarTaskOptions({
			path: { calendarTaskId },
		}),
		retry: false,
	});
	if (data) return { kind: "found", task: data };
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

export type TaskWriteOutcome =
	| { kind: "written" }
	| { kind: "refused"; message: string };

const written = (): TaskWriteOutcome => ({ kind: "written" });
const refused = (error: unknown): TaskWriteOutcome => ({
	kind: "refused",
	message: formatErrorMessage(error),
});

/** Without its `etag`, because the latest write of a task wins. */
type TaskRef = Pick<
	RemitImapCalendarTaskResponse,
	"calendarTaskId" | "calendarId"
>;

/**
 * A 409 says that other writes of the task landed at the same moment and that
 * nothing of this one was saved, so the same request is sent again.
 */
const AGAIN_AFTER_409 = {
	retry: (failures: number, error: unknown) =>
		failures < 3 && getErrorStatus(error) === 409,
	retryDelay: (failures: number) => 100 * 3 ** failures,
};

export function useCalendarTaskWrites() {
	const queryClient = useQueryClient();
	const { solved } = useErrorBanners();
	const invalidate = useInvalidateCalendarReads();
	const create = useMutation({
		...calendarTaskOperationsCreateCalendarTaskMutation(),
		...AGAIN_AFTER_409,
		onSuccess: invalidate,
	});
	const update = useMutation({
		...calendarTaskDetailOperationsUpdateCalendarTaskMutation(),
		...AGAIN_AFTER_409,
		onMutate: ({ path, body }) => {
			// The "Try again" of an earlier tick would undo this one.
			if (body.completed !== undefined) solved("ticked", [path.calendarTaskId]);
		},
		onSuccess: (task) => {
			// The next press asks for the opposite of this, so it can't wait for a read.
			queryClient.setQueryData(
				calendarTaskDetailOperationsGetCalendarTaskOptions({
					path: { calendarTaskId: task.calendarTaskId },
				}).queryKey,
				task,
			);
			queryClient.setQueriesData<CalendarTaskOperationsListCalendarTasksResponse>(
				{ queryKey: [{ _id: "calendarTaskOperationsListCalendarTasks" }] },
				(listed) =>
					listed && {
						...listed,
						items: listed.items.map((item) =>
							item.calendarTaskId === task.calendarTaskId ? task : item,
						),
					},
			);
			invalidate();
		},
	});
	const remove = useMutation({
		...calendarTaskDetailOperationsDeleteCalendarTaskMutation(),
		...AGAIN_AFTER_409,
		onSuccess: (_data, { path }) => {
			solved("ticked", [path.calendarTaskId]);
			invalidate();
		},
	});

	const createTask = useCallback(
		(input: RemitImapCreateCalendarTaskInput) =>
			create.mutateAsync({ body: input }).then(written).catch(refused),
		[create],
	);
	const updateTask = useCallback(
		(task: TaskRef, patch: RemitImapUpdateCalendarTaskInput) =>
			update
				.mutateAsync({
					path: { calendarTaskId: task.calendarTaskId },
					query: { calendarId: task.calendarId },
					body: patch,
				})
				.then(written)
				.catch(refused),
		[update],
	);
	const deleteTask = useCallback(
		(task: TaskRef) =>
			remove
				.mutateAsync({
					path: { calendarTaskId: task.calendarTaskId },
					query: { calendarId: task.calendarId },
				})
				.then(written)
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
