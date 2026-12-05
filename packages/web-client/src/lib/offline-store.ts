import type { Query } from "@tanstack/react-query";
import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { readDownloadedMail } from "./client-error-beacon";
import { taggedFetch } from "./network-error";
import { OfflineUnavailableError } from "./offline-error";
/** Independent of shell/build versions. A stored partition of another format is wiped at startup. */
export const OFFLINE_FORMAT = 3;
export const PERSIST_BUSTER = String(OFFLINE_FORMAT);
export const PARTITION_HEADER = "x-remit-partition";
export const BINDING_HEADER = "x-remit-binding";
export const SAVE_FAILED = "remit:offline-save-failed";

/**
 * The only requests the worker binds and stores: a GET to one of the generated
 * client's six reading operations under the default `/api` base, same-origin.
 */
export const isReadingRequest = (
	method: string,
	url: URL,
	origin: string,
): boolean =>
	method === "GET" &&
	url.origin === origin &&
	/^\/api\/(?:accounts\/[^/]+\/mailboxes|messages\/[^/]+|threads\/[^/]+\/messages|mailboxes\/[^/]+\/threads(?:\/search)?|threads)$/.test(
		url.pathname,
	);

export interface Partition {
	key: string;
	generation: string;
	format: number;
	epoch: string;
}
/** What a tab verified; the stored record's format is checked separately. */
export type Binding = Omit<Partition, "format">;
export interface Refresh {
	apiUrl: string;
	sessionUrl: string;
}

export async function readSession(
	url: string,
): Promise<{ partitionKey: string } | null> {
	const response = await fetch(url, {
		cache: "no-store",
		credentials: "same-origin",
		redirect: "manual",
		headers: { "X-Requested-With": "XMLHttpRequest" },
	});
	if (
		response.status === 401 ||
		response.status === 403 ||
		response.type === "opaqueredirect"
	)
		return null;
	if (
		response.status !== 200 ||
		response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
			"application/json"
	)
		throw new Error(`Session verification failed: ${response.status}`);
	const session: { partitionKey?: unknown } | null = await response.json();
	const partitionKey = session?.partitionKey;
	if (typeof partitionKey !== "string" || !partitionKey)
		throw new Error("Session partition key is empty");
	return { partitionKey };
}

const OFFLINE_DATABASE = "remit-offline";
/** Only a write creates the database; a read of a browser without one finds nothing. */
function database(create: true): Promise<IDBDatabase>;
function database(create: false): Promise<IDBDatabase | undefined>;
function database(create: boolean): Promise<IDBDatabase | undefined> {
	return new Promise((resolve, reject) => {
		let absent = false;
		const request = indexedDB.open(OFFLINE_DATABASE, 1);
		request.onupgradeneeded = () => {
			if (create) {
				request.result.createObjectStore("data");
				return;
			}
			absent = true;
			request.transaction?.abort();
		};
		request.onsuccess = () => {
			// A wipe deletes the database; a connection still open must not block it.
			request.result.onversionchange = () => request.result.close();
			resolve(request.result);
		};
		request.onerror = () =>
			absent ? resolve(undefined) : reject(request.error);
	});
}
export const offlineRecord = async <T>(key: string): Promise<T | undefined> => {
	const db = await database(false);
	if (!db) return undefined;
	try {
		return await new Promise<T | undefined>((resolve, reject) => {
			const request = db.transaction("data").objectStore("data").get(key);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	} finally {
		db.close();
	}
};
export const writeOfflineRecord = async (
	key: string,
	value: unknown,
): Promise<void> => {
	const db = await database(true);
	try {
		await new Promise<void>((resolve, reject) => {
			const tx = db.transaction("data", "readwrite");
			const store = tx.objectStore("data");
			if (value === undefined) store.delete(key);
			else store.put(value, key);
			tx.oncomplete = () => resolve();
			tx.onabort = () => reject(tx.error);
			tx.onerror = () => reject(tx.error);
		});
	} finally {
		db.close();
	}
};
const contentCacheName = (partition: Partition): string =>
	`remit-content-v${OFFLINE_FORMAT}-${encodeURIComponent(partition.key)}-${partition.generation}`;
export const samePartition = (a: Partition | undefined, b: Binding): boolean =>
	a?.key === b.key &&
	a.generation === b.generation &&
	a.epoch === b.epoch &&
	a.format === OFFLINE_FORMAT;
export const currentPartition = async (partition: Binding): Promise<boolean> =>
	samePartition(await offlineRecord<Partition>("partition"), partition) &&
	(await offlineRecord<string>("epoch")) === partition.epoch;
export const requirePartition = async (partition: Binding): Promise<void> => {
	if (!(await currentPartition(partition)))
		throw new OfflineUnavailableError(
			"Downloads were removed in another tab. Reopen the app.",
		);
};
export const storageLock = async <T>(work: () => Promise<T>): Promise<T> =>
	await navigator.locks.request("remit-offline-storage", work);

export const commitOffline = async <T>(
	partition: Binding,
	work: () => Promise<T>,
): Promise<T> =>
	storageLock(async () => {
		await requirePartition(partition);
		return work();
	});
/** Outside the mail database, so a wipe keeps it. */
export const REFRESH_OFF = "remit:background-refresh-off";
export const refreshOff = async (): Promise<boolean> => {
	if (await offlineRecord<boolean>("refresh-off"))
		localStorage.setItem(REFRESH_OFF, "true");
	return localStorage.getItem(REFRESH_OFF) !== null;
};

/**
 * Deletes the database first, the durable revocation: `partition` and `epoch`
 * go in one step and an empty browser gets none. The caller holds the storage
 * lock. Content caches go in `finally`, so a failed delete still clears them.
 */
export const clearOffline = async (): Promise<void> => {
	await refreshOff(); // carries a format-2 opt-out out before the delete
	try {
		await new Promise<void>((resolve, reject) => {
			const request = indexedDB.deleteDatabase(OFFLINE_DATABASE);
			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	} finally {
		for (const name of await caches.keys())
			if (name.startsWith("remit-content-")) await caches.delete(name);
	}
};

export const admitContent = (
	response: Response,
	mime: string,
	partition?: Partition,
): boolean =>
	response.status === 200 &&
	!response.redirected &&
	["basic", "cors", "default"].includes(response.type) &&
	(!partition || response.headers.get(PARTITION_HEADER) === partition.key) &&
	!/(?:^|,)\s*no-store\b/i.test(response.headers.get("cache-control") ?? "") &&
	response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ===
		mime.toLowerCase();

const contentCacheKey = (url: string): string => {
	const target = new URL(url, location.origin);
	if (
		target.origin !== location.origin ||
		!target.pathname.startsWith("/content/") ||
		/\/exports?(?:\/|$)/i.test(target.pathname)
	)
		throw new Error("Only same-origin mail parts can be downloaded");
	return `${target.origin}${target.pathname}`;
};

async function readContent(partition: Partition, key: string, mime: string) {
	const saved = await offlineRecord<{ mime: string }>(
		`part:${partition.generation}:${key}`,
	);
	if (saved?.mime === mime)
		return caches.match(key, { cacheName: contentCacheName(partition) });
}

async function storeContent(
	partition: Partition,
	key: string,
	mime: string,
	response: Response,
) {
	const cache = await caches.open(contentCacheName(partition));
	await cache.put(key, response.clone());
	await writeOfflineRecord(`part:${partition.generation}:${key}`, { mime });
}

type ContentCommits = {
	commit<T>(partition: Partition, work: () => Promise<T>): Promise<T>;
	write<T>(partition: Partition, work: () => Promise<T>): Promise<T>;
};

export async function downloadPart(
	partition: Partition,
	url: string,
	mime: string,
	network: () => Promise<Response>,
	commits: ContentCommits,
): Promise<Response> {
	const key = contentCacheKey(url);
	// The lookup runs after the partition fence, and the body is read after the
	// lock is released, so a fence rejection never reports and no read holds it.
	const cached = await commits.commit(partition, () =>
		readDownloadedMail(readContent(partition, key, mime)),
	);
	if (cached)
		return new Response(await readDownloadedMail(cached.blob()), cached);
	const response = await network();
	if (admitContent(response, mime, partition))
		await commits.write(partition, () =>
			storeContent(partition, key, mime, response),
		);
	await requirePartition(partition);
	return response;
}

/** Explicit reading allowlist; settings, auth, drafts and mutations never persist. */
export const retainedReadingQuery = (
	query: Pick<Query, "queryKey">,
): boolean => {
	const first = query.queryKey[0];
	if (!first || typeof first !== "object" || !("_id" in first)) return false;
	if ("headers" in first || "body" in first) return false;
	return new Set([
		"mailboxOperationsListMailboxes",
		"messageOperationsDescribeMessage",
		"threadDetailOperationsListThreadMessages",
		"threadOperationsListThreads",
		"threadOperationsSearchThreads",
		"unifiedThreadOperationsListAllThreads",
	]).has(String(first._id));
};

/** Preserve the last successful descriptor even when a list page or error replaces it. */
export const mergePersistedQueries = (
	previous: PersistedClient | undefined,
	client: PersistedClient,
): PersistedClient => {
	const queries = new Map(
		previous?.clientState.queries.map((query) => [query.queryHash, query]),
	);
	for (const query of client.clientState.queries) {
		const existing = queries.get(query.queryHash);
		if (!existing || query.state.dataUpdatedAt >= existing.state.dataUpdatedAt)
			queries.set(query.queryHash, query);
	}
	return {
		...client,
		clientState: { mutations: [], queries: [...queries.values()] },
	};
};

export async function persistQueries(
	partition: Partition,
	client: PersistedClient,
) {
	const key = `queries:${partition.generation}`;
	const previous = await offlineRecord<PersistedClient>(key);
	await writeOfflineRecord(key, mergePersistedQueries(previous, client));
}

/** A successful answer must name the tenant the request was bound to. */
export const checkProvenance = (
	response: Response,
	partition: Binding,
): void => {
	if (response.ok && response.headers.get(PARTITION_HEADER) !== partition.key)
		throw new Error(
			"Response tenant provenance is missing or changed; nothing was saved",
		);
};

/** Trusts the worker's storage check only on a response it marked as checked. */
export const acceptBound = async (
	response: Response,
	binding: Binding,
): Promise<void> => {
	if (response.headers.get(BINDING_HEADER) !== "checked")
		await requirePartition(binding);
	checkProvenance(response, binding);
};

export async function fetchInPartition(
	partition: Partition,
	input: Parameters<typeof fetch>[0],
	init?: RequestInit,
): Promise<Response> {
	const response = await taggedFetch(input, init);
	await requirePartition(partition);
	checkProvenance(response, partition);
	return response;
}
