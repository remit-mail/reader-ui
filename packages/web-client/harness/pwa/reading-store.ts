import { safeJsonParse } from "../../src/lib/json";
import { sessionRedirectAs401 } from "../../src/lib/network-error";
import { OfflineUnavailableError } from "../../src/lib/offline-error";
import {
	BINDING_HEADER,
	type Binding,
	commitOffline,
	database,
	isReadingRequest,
	PARTITION_HEADER,
	type Partition,
	SAVE_FAILED,
	samePartition,
	writeOfflineRecord,
} from "../../src/lib/offline-store";

export const DOWNLOADS_PATH = "/api/offline/downloads";
export const OFFLINE_REVOKED = "remit:offline-revoked";

const readingKey = (binding: Binding, url: string): string => {
	const { pathname, search } = new URL(url);
	return `api:${binding.generation}:${pathname}${search}`;
};
const stale = (): Response =>
	new Response(null, { status: 409, headers: { [BINDING_HEADER]: "stale" } });
const checked = (binding: Binding, body: BodyInit, type: string): Response =>
	new Response(body, {
		headers: {
			"content-type": type,
			[PARTITION_HEADER]: binding.key,
			[BINDING_HEADER]: "checked",
		},
	});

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
		writeOfflineRecord(readingKey(binding, url), reading),
	);
}

/**
 * Reads partition, epoch and the requested records in one readonly
 * transaction without the storage lock, so a wipe in progress never delays it.
 * `409 stale` once the binding was revoked.
 */
const readStored = async <T>(
	binding: Binding,
	read: (store: IDBObjectStore) => () => T,
	answer: (value: T) => Response | undefined,
): Promise<Response | undefined> => {
	const db = await database(false);
	if (!db) return stale();
	try {
		const store = db.transaction("data").objectStore("data");
		const partition: IDBRequest<Partition | undefined> = store.get("partition");
		const epoch: IDBRequest<string | undefined> = store.get("epoch");
		const value = read(store);
		await new Promise<void>((resolve, reject) => {
			store.transaction.oncomplete = () => resolve();
			store.transaction.onabort = () => reject(store.transaction.error);
		});
		if (
			!samePartition(partition.result, binding) ||
			epoch.result !== binding.epoch
		)
			return stale();
		return answer(value());
	} finally {
		db.close();
	}
};

const readReading = (
	binding: Binding,
	url: string,
): Promise<Response | undefined> =>
	readStored(
		binding,
		(store) => {
			const request: IDBRequest<Reading | undefined> = store.get(
				readingKey(binding, url),
			);
			return () => request.result;
		},
		(reading) => reading && checked(binding, reading.body, reading.type),
	);

/** This generation's describe-message records, `/api/messages/<id>`, as one JSON array. */
const listDownloads = async (binding: Binding): Promise<Response> => {
	const prefix = `api:${binding.generation}:/api/messages/`;
	const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
	const response = await readStored(
		binding,
		(store) => {
			const keys = store.getAllKeys(range);
			const readings: IDBRequest<Reading[]> = store.getAll(range);
			return () =>
				readings.result.filter(
					(_, index) =>
						!String(keys.result[index]).slice(prefix.length).includes("/"),
				);
		},
		(readings) =>
			checked(
				binding,
				`[${readings.map(({ body }) => body).join(",")}]`,
				"application/json",
			),
	);
	return response ?? stale();
};

async function respondBound(
	request: Request,
	binding: Binding,
	waitUntil: (work: Promise<unknown>) => void,
	tell: (type: string) => Promise<void>,
): Promise<Response> {
	if (new URL(request.url).pathname === DOWNLOADS_PATH)
		return listDownloads(binding);
	let response: Response;
	try {
		response = sessionRedirectAs401(await fetch(request));
	} catch (error) {
		const stored = await readReading(binding, request.url);
		if (!stored || request.signal.aborted) throw error;
		return stored;
	}
	// Provenance only; the binding is checked when the save commits. An auth
	// refusal carries no partition header and passes to the page.
	const partition = response.headers.get(PARTITION_HEADER);
	if (partition === null ? response.status === 200 : partition !== binding.key)
		return stale();
	if (admitReading(response))
		waitUntil(
			saveReading(binding, request.url, response.clone()).catch(
				(error: unknown) =>
					tell(
						error instanceof OfflineUnavailableError
							? OFFLINE_REVOKED
							: SAVE_FAILED,
					),
			),
		);
	// The page skips its own storage check only on a response marked here.
	const marked = new Response(response.body, response);
	marked.headers.set(BINDING_HEADER, "checked");
	return marked;
}

/**
 * The worker's answer to a same-origin reading GET that carries a binding,
 * or undefined so every other request passes through untouched. `tell` posts
 * a message of that type to the requesting tab.
 */
export const respondReading = (
	request: Request,
	origin: string,
	waitUntil: (work: Promise<unknown>) => void,
	tell: (type: string) => Promise<void>,
): Promise<Response> | undefined => {
	const header = request.headers.get(BINDING_HEADER);
	if (
		header === null ||
		!isReadingRequest(request.method, new URL(request.url), origin)
	)
		return undefined;
	return safeJsonParse<unknown>(header).then((value) => {
		const binding = toBinding(value);
		return binding ? respondBound(request, binding, waitUntil, tell) : stale();
	}, stale);
};
