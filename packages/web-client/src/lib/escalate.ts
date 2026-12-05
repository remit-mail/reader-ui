import { isUnauthenticated } from "./error-classifier";
import {
	checkSession,
	getOfflineRuntime,
	isLeaving,
	offeredOffline,
	requestRenewal,
} from "./offline-runtime";
import { reportSignedOut } from "./signed-out";

/**
 * Confirmed authentication refusals go to one session check; other errors stay
 * with their owner. Only a refused check asks the renewal gate, and the notice
 * shows only when renewal refuses. With the runtime, a 401 during a check, or
 * after one refused, adds nothing: the check's own verdict decides.
 */
export const escalate = (error: unknown): void => {
	if (!isUnauthenticated(error) || isLeaving()) return;
	const runtime = getOfflineRuntime();
	if (runtime) {
		if (runtime.state.verified) void runtime.verify();
		return;
	}
	if (!navigator.onLine) return;
	if (!offeredOffline()) {
		reportSignedOut();
		return;
	}
	checkSession().then(
		(partition) => {
			if (partition === null && !requestRenewal()) reportSignedOut();
		},
		() => undefined,
	);
};
