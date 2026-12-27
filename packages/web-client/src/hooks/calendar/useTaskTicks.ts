/**
 * Ticking tasks on the calendar, where a person can press again before the
 * first press is saved. The presses on one task go out one at a time, and what was
 * pressed last counts.
 */
import type { RemitImapCalendarTaskResponse } from "@remit/api-http-client/types.gen.ts";
import { useCallback } from "react";
import { useCalendarTaskWrites } from "./useCalendarTasks";

/** A tick that wasn't saved: why, and what was asked last. */
interface TickRefused {
	message: string;
	completed: boolean;
}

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

			for (;;) {
				const sent = wanted;
				const outcome = await updateTask(task, { completed: sent });
				wanted = asked.get(id) ?? sent;
				if (outcome.kind === "written" && wanted !== sent) continue;
				asked.delete(id);
				return outcome.kind === "written"
					? undefined
					: { message: outcome.message, completed: wanted };
			}
		},
		[updateTask],
	);
}
