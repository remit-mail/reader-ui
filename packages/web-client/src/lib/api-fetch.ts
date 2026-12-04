import { taggedFetch } from "./network-error";
import { OfflineUnavailableError } from "./offline-error";
import { getOfflineRuntime } from "./offline-runtime";
import {
	BINDING_HEADER,
	checkProvenance,
	fetchInPartition,
	isReadingRequest,
} from "./offline-store";
import { controlledByThisBuild } from "./pwa-update";

/** The mail API boundary, independent of API origin and authentication transport. */
export const apiFetch: typeof fetch = async (input, init) => {
	const runtime = getOfflineRuntime();
	if (!runtime) return taggedFetch(input, init);
	const method =
		init?.method ?? (input instanceof Request ? input.method : "GET");
	const url = new URL(
		input instanceof Request ? input.url : String(input),
		location.href,
	);
	// Only this build's worker checks a binding; any other page keeps the
	// partition-checked fetch.
	if (
		!isReadingRequest(method, url, location.origin) ||
		!(await controlledByThisBuild())
	)
		return fetchInPartition(
			await runtime.authorizeNetwork(method),
			input,
			init,
		);
	// The worker checks the binding against storage, so the page opens none.
	const { key, generation, epoch } = await runtime.authorizeNetwork(
		"GET",
		false,
	);
	const request = new Request(input, init);
	request.headers.set(
		BINDING_HEADER,
		JSON.stringify({ key, generation, epoch }),
	);
	const response = await taggedFetch(request);
	if (
		response.status === 409 &&
		response.headers.get(BINDING_HEADER) === "stale"
	) {
		runtime.revoke();
		throw new OfflineUnavailableError(
			"Downloads were removed in another tab. Reopen the app.",
		);
	}
	checkProvenance(response, { key, generation, epoch });
	return response;
};
