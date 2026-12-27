/**
 * Ticking tasks on the calendar, where a person can press again before the
 * first press is saved. The presses on one task go out one at a time, each over
 * the version the one before it made, and what was pressed last counts.
 */
import type { RemitImapCalendarTaskResponse } from "@remit/api-http-client/types.gen.ts";
import { useCallback } from "react";
import {
	type TaskUpdateOutcome,
	useCalendarTaskWrites,
} from "./useCalendarTasks";

/** A tick that wasn't saved: what was asked last, and over which version. */
export type TickRefused = Exclude<TaskUpdateOutcome, { kind: "written" }> & {
	task: RemitImapCalendarTaskResponse;
	completed: boolean;
};

type TickTask = (
	task: RemitImapCalendarTaskResponse,
	/** Left out, it is the opposite of what the task is, or is about to be. */
	completed?: boolean,
) => Promise<TickRefused | undefined>;

/**
 * What was asked last, for each task with a tick on its way. It outlives the
 * calendar's screen, because somebody can leave and be back before the answer.
 */
const asked = new Map<string, boolean>();

export function useTaskTicks(): TickTask {
	const { updateTask } = useCalendarTaskWrites();

	return useCallback(
		async (task, completed) => {
			const id = task.calendarTaskId;
			const underway = asked.get(id);
			let wanted = completed ?? !(underway ?? task.completed);
			asked.set(id, wanted);
			if (underway !== undefined) return;

			for (let over = task; ; ) {
				const sent = wanted;
				const outcome = await updateTask(over, { completed: sent });
				wanted = asked.get(id) ?? sent;
				if (outcome.kind === "written" && wanted !== sent) {
					over = outcome.task;
					continue;
				}
				asked.delete(id);
				return outcome.kind === "written"
					? undefined
					: { ...outcome, task: over, completed: wanted };
			}
		},
		[updateTask],
	);
}
