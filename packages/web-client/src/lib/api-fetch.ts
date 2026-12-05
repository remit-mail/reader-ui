import { getOfflineRuntime } from "./offline-runtime";
import { acceptBound, BINDING_HEADER, isReadingRequest } from "./offline-store";
import { sessionFetch } from "./session";

export const apiFetch: typeof fetch = async (input, init) => {
	const runtime = getOfflineRuntime();
	if (!runtime) return sessionFetch(input, init);
	const method =
		init?.method ?? (input instanceof Request ? input.method : "GET");
	const url = new URL(
		input instanceof Request ? input.url : String(input),
		location.href,
	);
	if (!isReadingRequest(method, url, location.origin))
		return sessionFetch(input, init);
	const partition = await runtime.localPartition();
	if (!partition) return sessionFetch(input, init);
	const { key, generation } = partition;
	const binding = { key, generation };
	const request = new Request(input, init);
	if (navigator.serviceWorker?.controller)
		request.headers.set(BINDING_HEADER, JSON.stringify(binding));
	const response = await sessionFetch(request);
	await acceptBound(response, binding);
	return response;
};
