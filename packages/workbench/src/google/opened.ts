import type { Change } from "./changes";

/** The calendar with this change opened. */
export const opened = (change: Change) => ({
	args: { changes: [change], open: { eventId: change.event.id } },
});
