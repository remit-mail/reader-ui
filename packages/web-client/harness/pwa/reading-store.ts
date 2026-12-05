import { safeJsonParse } from "../../src/lib/json";
import {
	BINDING_HEADER,
	type Binding,
	commitOffline,
	currentPartition,
	isReadingRequest,
	offlineRecord,
	PARTITION_HEADER,
	storageLock,
	writeOfflineRecords,
} from "../../src/lib/offline-store";

const readingKey = (binding: Binding, url: string): string => {
	const { pathname, search } = new URL(url);
	return `api:${binding.generation}:${pathname}${search}`;
};
const stale = (): Response =>
	new Response(null, { status: 409, headers: { [BINDING_HEADER]: "stale" } });

const toBinding = (value: unknown): Binding | undefined => {
	const { key, generation, epoch } = Object(value);
	return [key, generation, epoch].every((field) => typeof field === "string")
		? { key, generation, epoch }
		: undefined;
};

type Reading = { body: string; type: string };

/** A reading answer worth keeping: a 200 JSON body that was not redirected. */
export const admitReading = (response: Response): boolean =>
	response.status === 200 &&
	!response.redirected &&
	response.headers.get("content-type")?.split(";")[0].trim() ===
		"application/json";

/** Reads the body outside the lock, then commits only if the binding survived. */
export async function saveReading(
	binding: Binding,
	url: string,
	response: Response,
): Promise<void> {
	const reading: Reading = {
		body: await response.text(),
		type: response.headers.get("content-type") ?? "",
	};
	await commitOffline(binding, () =>
		writeOfflineRecords({ [readingKey(binding, url)]: reading }),
	);
}

/** A stored reading, `409 stale` once the binding was revoked, or undefined on a miss. */
const readReading = (
	binding: Binding,
	url: string,
): Promise<Response | undefined> =>
	storageLock(async () => {
		if (!(await currentPartition(binding))) return stale();
		const reading = await offlineRecord<Reading>(readingKey(binding, url));
		return (
			reading &&
			new Response(reading.body, {
				headers: {
					"content-type": reading.type,
					[PARTITION_HEADER]: binding.key,
					[BINDING_HEADER]: "checked",
				},
			})
		);
	});

async function respondBound(
	request: Request,
	binding: Binding,
	waitUntil: (work: Promise<unknown>) => void,
	saveFailed: () => Promise<void>,
): Promise<Response> {
	let response: Response;
	try {
		response = await fetch(request);
	} catch (error) {
		const stored = await readReading(binding, request.url);
		if (!stored || request.signal.aborted) throw error;
		return stored;
	}
	if (
		!(await currentPartition(binding)) ||
		(response.status === 200 &&
			response.headers.get(PARTITION_HEADER) !== binding.key)
	)
		return stale();
	if (!admitReading(response)) return response;
	waitUntil(
		saveReading(binding, request.url, response.clone()).catch(saveFailed),
	);
	// The page skips its own storage check only on a response marked here.
	const checked = new Response(response.body, response);
	checked.headers.set(BINDING_HEADER, "checked");
	return checked;
}

/**
 * The worker's answer to a same-origin reading GET that carries a binding,
 * or undefined so every other request passes through untouched.
 */
export const respondReading = (
	request: Request,
	origin: string,
	waitUntil: (work: Promise<unknown>) => void,
	saveFailed: () => Promise<void>,
): Promise<Response> | undefined => {
	const header = request.headers.get(BINDING_HEADER);
	if (
		header === null ||
		!isReadingRequest(request.method, new URL(request.url), origin)
	)
		return undefined;
	return safeJsonParse<unknown>(header).then((value) => {
		const binding = toBinding(value);
		return binding
			? respondBound(request, binding, waitUntil, saveFailed)
			: stale();
	}, stale);
};
