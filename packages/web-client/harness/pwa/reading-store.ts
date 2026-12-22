import type { SidebarOperationsListSidebarResponse } from "@remit/api-http-client/types.gen.ts";
import { safeJsonParse } from "../../src/lib/json";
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
	SIDEBAR_PATH,
	STORED_HEADER,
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
const checked = (binding: Binding, body: BodyInit, type: string): Response =>
	new Response(body, {
		headers: {
			"content-type": type,
			[PARTITION_HEADER]: binding.key,
			[BINDING_HEADER]: "checked",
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
	await storageLock(async () => {
		if (!(await currentPartition(binding))) return;
		await writeOfflineRecords(
			new URL(url).pathname === SIDEBAR_PATH
				? await sidebarRecords(binding, url, reading)
				: { [readingKey(binding, url)]: reading },
		);
	});
}

type SidebarLoad = {
	next: string;
	items: SidebarOperationsListSidebarResponse["items"];
};

/**
 * A sidebar's pages are held aside until the last one is in, and then replace
 * the saved sidebar as a single page. A load cut short leaves the saved one whole.
 */
const sidebarRecords = async (
	binding: Binding,
	url: string,
	{ body, type }: Reading,
): Promise<Record<string, unknown>> => {
	const loadKey = `sidebar-load:${binding.generation}`;
	const { origin, searchParams } = new URL(url);
	const token = searchParams.get("continuationToken");
	const page: SidebarOperationsListSidebarResponse = JSON.parse(body);
	const load = token ? await offlineRecord<SidebarLoad>(loadKey) : undefined;
	if (token && load?.next !== token) return {};
	const items = [...(load?.items ?? []), ...page.items];
	if (page.continuationToken)
		return { [loadKey]: { next: page.continuationToken, items } };
	return {
		[loadKey]: undefined,
		[readingKey(binding, `${origin}${SIDEBAR_PATH}`)]: {
			body: JSON.stringify({ items }),
			type,
		},
	};
};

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
		(reading) => {
			if (!reading) return undefined;
			const answer = checked(binding, reading.body, reading.type);
			answer.headers.set(STORED_HEADER, "true");
			return answer;
		},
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
	saveFailed: () => Promise<void>,
): Promise<Response> {
	if (new URL(request.url).pathname === DOWNLOADS_PATH)
		return listDownloads(binding);
	let response: Response;
	try {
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
