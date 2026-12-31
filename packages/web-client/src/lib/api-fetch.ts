import { getOfflineRuntime } from "./offline-runtime";
import {
	acceptBound,
	BINDING_HEADER,
	isReadingRequest,
	SAVED_HEADER,
} from "./offline-store";
import { serverAnswers, sessionFetch } from "./session";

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
	const hasWorker = !!navigator.serviceWorker?.controller;
	const ask = (savedOnly: boolean) => {
		const request = new Request(input, init);
		if (hasWorker) request.headers.set(BINDING_HEADER, JSON.stringify(binding));
		if (savedOnly) request.headers.set(SAVED_HEADER, "only");
		return sessionFetch(request);
	};
	const response = await ask(false).catch((error) => {
		if (serverAnswers() || !hasWorker) throw error;
		return ask(true);
	});
	await acceptBound(response, binding);
	return response;
};
