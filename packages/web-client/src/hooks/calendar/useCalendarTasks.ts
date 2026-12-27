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
import {
	type UseMutationOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { getErrorStatus } from "../../lib/error-classifier";
import { abortableDelay } from "../../lib/mailbox-sync-wait";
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

interface TaskRefused {
	kind: "refused";
	message: string;
	/** The task changed elsewhere, so the same write fails again. */
	conflict: boolean;
}

export type TaskWriteOutcome = { kind: "written" } | TaskRefused;

/** With the version it made, which the next write of the task goes over. */
export type TaskUpdateOutcome =
	| { kind: "written"; task: RemitImapCalendarTaskResponse }
	| TaskRefused;

const refused = (error: unknown): TaskRefused => {
	const conflict = getErrorStatus(error) === 412;
	return {
		kind: "refused",
		conflict,
		message: conflict
			? "This task changed while you were looking at it. Close it and open it again."
			: formatErrorMessage(error),
	};
};

type TaskRef = Pick<
	RemitImapCalendarTaskResponse,
	"calendarTaskId" | "calendarId" | "etag"
>;

/** How long a write that got a 409 waits before each time it is sent again. */
const OVERTAKEN_WAITS = [100, 300, 900];

/**
 * A 409 says that other writes of the task landed at the same moment and that
 * nothing of this one was saved, so the same request is sent again.
 *
 * React Query's own `retry` waits for as long as the page is hidden, and
 * somebody who leaves right after a press would lose what they did.
 */
const sendingAgain = <Data, Refusal, Variables>({
	mutationFn,
	...options
}: UseMutationOptions<Data, Refusal, Variables>): UseMutationOptions<
	Data,
	Refusal,
	Variables
> => ({
	...options,
	mutationFn: async (variables, context) => {
		if (!mutationFn) throw new Error("this write sends nothing");
		for (const wait of OVERTAKEN_WAITS) {
			try {
				return await mutationFn(variables, context);
			} catch (error) {
				if (getErrorStatus(error) !== 409) throw error;
			}
			await abortableDelay(wait);
		}
		return mutationFn(variables, context);
	},
});

export function useCalendarTaskWrites() {
	const queryClient = useQueryClient();
	const invalidate = useInvalidateCalendarReads();
	const create = useMutation({
		...sendingAgain(calendarTaskOperationsCreateCalendarTaskMutation()),
		onSuccess: invalidate,
	});
	const update = useMutation({
		...sendingAgain(calendarTaskDetailOperationsUpdateCalendarTaskMutation()),
		onSuccess: (task) => {
			// The next write is built on this version, so it can't wait for a read.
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
		...sendingAgain(calendarTaskDetailOperationsDeleteCalendarTaskMutation()),
		onSuccess: invalidate,
	});

	const createTask = useCallback(
		(input: RemitImapCreateCalendarTaskInput) =>
			create
				.mutateAsync({ body: input })
				.then((): TaskWriteOutcome => ({ kind: "written" }))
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
				.then((task): TaskUpdateOutcome => ({ kind: "written", task }))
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
				.then((): TaskWriteOutcome => ({ kind: "written" }))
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
