import { taggedFetch } from "./network-error";
import { OfflineUnavailableError } from "./offline-error";
import { getOfflineRuntime } from "./offline-runtime";
import {
	acceptBound,
	BINDING_HEADER,
	fetchInPartition,
	isReadingRequest,
} from "./offline-store";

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
	// Without a controller no worker can check a binding, so none is sent.
	if (
		!isReadingRequest(method, url, location.origin) ||
		!navigator.serviceWorker?.controller
	)
		return fetchInPartition(
			await runtime.authorizeNetwork(method),
			input,
			init,
		);
	const { key, generation, epoch } = await runtime.authorizeNetwork(
		"GET",
		false,
	);
	const binding = { key, generation, epoch };
	const request = new Request(input, init);
	request.headers.set(BINDING_HEADER, JSON.stringify(binding));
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
	await acceptBound(response, binding);
	return response;
};
