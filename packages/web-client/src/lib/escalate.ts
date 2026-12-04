import { isUnauthenticated } from "./error-classifier";
import { getOfflineRuntime } from "./offline-runtime";
import { reportSignedOut } from "./signed-out";

/**
 * Confirmed authentication refusals go to the session check; other errors stay
 * with their owner. A 401 during a check, or after one refused, adds nothing:
 * the check's own verdict decides renewal and the notice.
 */
export const escalate = (error: unknown): void => {
	if (!isUnauthenticated(error)) return;
	const runtime = getOfflineRuntime();
	if (!runtime) reportSignedOut();
	else if (runtime.state.verified) void runtime.verify();
};
