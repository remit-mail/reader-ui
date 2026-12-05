import { isUnauthenticated } from "./error-classifier";
import { getOfflineRuntime, offeredOffline } from "./offline-runtime";
import { reportSignedOut } from "./signed-out";

/**
 * Confirmed authentication refusals renew the session; other errors stay with
 * their owner. Without a runtime the host's renewal runs directly. With one, a
 * 401 during a check, or after one refused, adds nothing: the check's own
 * verdict decides renewal and the notice.
 */
export const escalate = (error: unknown): void => {
	if (!isUnauthenticated(error)) return;
	const runtime = getOfflineRuntime();
	if (runtime) {
		if (runtime.state.verified) void runtime.verify();
		return;
	}
	if (!(navigator.onLine && offeredOffline()?.renewSession?.()))
		reportSignedOut();
};
