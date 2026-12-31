import type { RemitImapDescribeMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { safeJsonParse } from "../../src/lib/json";
import {
	describedText,
	pickRenderablePart,
} from "../../src/lib/message-body-source";
import {
	BINDING_HEADER,
	type Binding,
	closeDatabase,
	currentPartition,
	DOWNLOADS_PATH,
	database,
	isReadingRequest,
	offlineRecord,
	PARTITION_HEADER,
	type Partition,
	SAVED_HEADER,
	samePartition,
	storageLock,
	writeOfflineRecords,
} from "../../src/lib/offline-store";

import { sessionFetch } from "../../src/lib/session";

const readingKey = (binding: Binding, url: string): string => {
	const { pathname, search } = new URL(url);
	return `api:${binding.generation}:${pathname}${search}`;
};
const stale = (): Response =>
	new Response(null, { status: 409, headers: { [BINDING_HEADER]: "stale" } });
/** An answer from the saved mail. */
const checked = (binding: Binding, body: BodyInit, type: string): Response =>
	new Response(body, {
		headers: {
			"content-type": type,
			[PARTITION_HEADER]: binding.key,
			[BINDING_HEADER]: "checked",
			[SAVED_HEADER]: "only",
		},
	});

const toBinding = (value: unknown): Binding | undefined => {
	const { key, generation } = Object(value);
	return [key, generation].every((field) => typeof field === "string")
		? { key, generation }
		: undefined;
};

type Reading = { body: string; type: string };

/** A reading answer worth keeping: a 200 JSON body that was not redirected. */
export const admitReading = (response: Response): boolean =>
	response.status === 200 &&
	!response.redirected &&
	response.headers.get("content-type")?.split(";")[0].trim() ===
		"application/json";

/**
 * A description that leaves the text out, as after a server went back a version,
 * keeps the text saved with the one before: it is the only copy offline.
 */
const keepText = (stored: Reading, reading: Reading): Reading => {
	const before: RemitImapDescribeMessageResponse = JSON.parse(stored.body);
	const after: RemitImapDescribeMessageResponse = JSON.parse(reading.body);
	const picked = pickRenderablePart(after.bodyParts);
	return describedText(after, picked) === undefined &&
		describedText(before, picked) !== undefined
		? { ...reading, body: JSON.stringify({ ...after, body: before.body }) }
		: reading;
};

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
	const key = readingKey(binding, url);
	const isDescription = /^\/api\/messages\/[^/]+$/.test(new URL(url).pathname);
	await storageLock(async () => {
		if (!(await currentPartition(binding))) return;
		const stored = isDescription
			? await offlineRecord<Reading>(key)
			: undefined;
		await writeOfflineRecords({
			[key]: stored ? keepText(stored, reading) : reading,
		});
	});
}

/**
 * Reads partition and the requested records in one readonly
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
		const value = read(store);
		await new Promise<void>((resolve, reject) => {
			store.transaction.oncomplete = () => resolve();
			store.transaction.onabort = () => reject(store.transaction.error);
		});
		if (!samePartition(partition.result, binding)) return stale();
		return answer(value());
	} finally {
		closeDatabase(db);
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

/**
 * This generation's describe-message records, `/api/messages/<id>`, as one JSON
 * array without `body`, the text of each email. A cursor holds one text at a time.
 */
const listDownloads = async (binding: Binding): Promise<Response> => {
	const prefix = `api:${binding.generation}:/api/messages/`;
	const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
	const response = await readStored(
		binding,
		(store) => {
			const downloads: string[] = [];
			const request = store.openCursor(range);
			request.onsuccess = () => {
				const cursor = request.result;
				if (!cursor) return;
				if (!String(cursor.key).slice(prefix.length).includes("/")) {
					const description = JSON.parse((cursor.value as Reading).body);
					delete description.body;
					downloads.push(JSON.stringify(description));
				}
				cursor.continue();
			};
			return () => downloads;
		},
		(downloads) =>
			checked(binding, `[${downloads.join(",")}]`, "application/json"),
	);
	return response ?? stale();
};

async function respondBound(
	request: Request,
	binding: Binding,
	waitUntil: (work: Promise<unknown>) => void,
	saveFailed: () => Promise<void>,
): Promise<Response> {
	if (new URL(request.url).pathname === DOWNLOADS_PATH)
		return listDownloads(binding);
	let response: Response;
	try {
		if (request.headers.has(SAVED_HEADER))
			throw new TypeError("Remit didn't answer.");
		response = await sessionFetch(request);
	} catch (error) {
		const stored = await readReading(binding, request.url);
		if (!stored || request.signal.aborted) throw error;
		return stored;
	}
	// Provenance only; the binding is checked when the save commits. An auth
	// refusal carries no partition header and passes to the page.
	if (response.status === 401) return response;
	if (!(await currentPartition(binding))) return stale();
	const partition = response.headers.get(PARTITION_HEADER);
	if (partition === null ? response.status === 200 : partition !== binding.key)
		return stale();
	if (!admitReading(response)) return response;
	waitUntil(
		saveReading(binding, request.url, response.clone()).catch(saveFailed),
	);
	// The page skips its own storage check only on a response marked here.
	const marked = new Response(response.body, response);
	marked.headers.set(BINDING_HEADER, "checked");
	return marked;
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
