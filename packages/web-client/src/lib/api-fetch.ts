import { BINDING_HEADER, isReadingPath } from "../../harness/pwa/reading-store";
import { taggedFetch } from "./network-error";
import { OfflineUnavailableError } from "./offline-error";
import { getOfflineRuntime } from "./offline-runtime";
import { checkProvenance, fetchInPartition } from "./offline-store";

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
	if (
		method !== "GET" ||
		url.origin !== location.origin ||
		!isReadingPath(url.pathname)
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
	)
		throw new OfflineUnavailableError(
			"Downloads were removed in another tab. Reopen the app.",
		);
	checkProvenance(response, { key, generation, epoch });
	return response;
};
