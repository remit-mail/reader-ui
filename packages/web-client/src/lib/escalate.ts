import { isUnauthenticated } from "./error-classifier";
import {
	getOfflineRuntime,
	type OfflineOptions,
	offeredOffline,
} from "./offline-runtime";
import { readSession } from "./offline-store";
import {
	isLeaving,
	renewOrReportSignedOut,
	reportSignedOut,
} from "./signed-out";

let checking: Promise<void> | undefined;

const checkSession = (offered: OfflineOptions): void => {
	checking ??= readSession(offered.sessionUrl)
		.then(
			(session) => {
				if (!session) renewOrReportSignedOut(offered.renewSession);
			},
			() => undefined,
		)
		.finally(() => {
			checking = undefined;
		});
};

/**
 * Confirmed authentication refusals go to one session check; other errors stay
 * with their owner. Only a refused check renews, and the notice shows only when
 * renewal refuses. With the runtime, a 401 during a check, or after one refused,
 * adds nothing: the check's own verdict decides.
 */
export const escalate = (error: unknown): void => {
	if (!isUnauthenticated(error) || isLeaving()) return;
	const runtime = getOfflineRuntime();
	if (runtime) {
		if (runtime.state.verified) void runtime.verify();
		return;
	}
	if (!navigator.onLine) return;
	const offered = offeredOffline();
	if (!offered) {
		reportSignedOut();
		return;
	}
	checkSession(offered);
};
