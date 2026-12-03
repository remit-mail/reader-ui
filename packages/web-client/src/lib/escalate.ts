import { isUnauthenticated } from "./error-classifier";
import { getOfflineRuntime } from "./offline-runtime";
import { reportSignedOut } from "./signed-out";

/**
 * A refused session: the session check confirms it before anything renews or
 * shows the notice. Without the offline runtime there is no check to run.
 */
export const sessionRefused = (): void => {
	const runtime = getOfflineRuntime();
	if (!runtime) {
		reportSignedOut();
		return;
	}
	runtime.sessionUnverified();
	if (navigator.onLine) void runtime.verify();
};

/** Confirmed authentication refusals invalidate the session; other errors stay with their owner. */
export const escalate = (error: unknown): void => {
	if (isUnauthenticated(error)) sessionRefused();
};
