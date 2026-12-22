import type { Query } from "@tanstack/react-query";
import { readDownloadedMail } from "./client-error-beacon";
import { OfflineUnavailableError } from "./offline-error";
import { sessionSignal } from "./session";
/** Independent of shell/build versions. A stored partition of another format is wiped at startup. */
export const OFFLINE_FORMAT = 3;
export const PARTITION_HEADER = "x-remit-partition";
export const BINDING_HEADER = "x-remit-binding";
export const DOWNLOADS_PATH = "/api/offline/downloads";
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
	(url.pathname === DOWNLOADS_PATH ||
		/^\/api\/(?:accounts\/[^/]+\/mailboxes|messages\/[^/]+|threads\/[^/]+\/messages|mailboxes\/[^/]+\/threads(?:\/search)?|threads)$/.test(
			url.pathname,
		));

export interface Partition {
	key: string;
	generation: string;
	format: number;
}
/** What a tab verified; the stored record's format is checked separately. */
export type Binding = Omit<Partition, "format">;
export interface Refresh {
	apiUrl: string;
	sessionUrl: string;
}

const OFFLINE_DATABASE = "remit-offline";
const connections = new Set<IDBDatabase>();

export const closeDatabase = (db: IDBDatabase): void => {
	connections.delete(db);
	db.close();
};
export const closeOfflineConnections = (): void => {
	for (const db of connections) closeDatabase(db);
};
/** Only a write creates the database; a read of a browser without one finds nothing. */
export function database(create: true): Promise<IDBDatabase>;
export function database(create: false): Promise<IDBDatabase | undefined>;
export function database(create: boolean): Promise<IDBDatabase | undefined> {
	return new Promise((resolve, reject) => {
		sessionSignal.throwIfAborted();
		let absent = false;
		const request = indexedDB.open(OFFLINE_DATABASE, 1);
		request.onupgradeneeded = () => {
			if (create && !sessionSignal.aborted) {
				request.result.createObjectStore("data");
				return;
			}
			absent = true;
			request.transaction?.abort();
		};
		request.onsuccess = () => {
			// A wipe deletes the database; a connection still open must not block it.
			const db = request.result;
			if (sessionSignal.aborted) {
				db.close();
				reject(sessionSignal.reason);
				return;
			}
			connections.add(db);
			db.onversionchange = () => closeDatabase(db);
			resolve(db);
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
		closeDatabase(db);
	}
};
/** One transaction; an `undefined` value deletes its key. */
export const writeOfflineRecords = async (
	entries: Record<string, unknown>,
): Promise<void> => {
	const db = await database(true);
	try {
		await new Promise<void>((resolve, reject) => {
			const tx = db.transaction("data", "readwrite");
			const store = tx.objectStore("data");
			for (const [key, value] of Object.entries(entries))
				if (value === undefined) store.delete(key);
				else store.put(value, key);
			tx.oncomplete = () => resolve();
			tx.onabort = () => reject(tx.error);
			tx.onerror = () => reject(tx.error);
		});
	} finally {
		closeDatabase(db);
	}
};
const contentCacheName = (partition: Partition): string =>
	`remit-content-v${OFFLINE_FORMAT}-${encodeURIComponent(partition.key)}-${partition.generation}`;
export const samePartition = (a: Partition | undefined, b: Binding): boolean =>
	a?.key === b.key &&
	a.generation === b.generation &&
	a.format === OFFLINE_FORMAT;
export const currentPartition = async (partition: Binding): Promise<boolean> =>
	samePartition(await offlineRecord<Partition>("partition"), partition);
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
	const wasOff = await offlineRecord<boolean>("refresh-off");
	if (wasOff) localStorage.setItem(REFRESH_OFF, "true");
	return localStorage.getItem(REFRESH_OFF) !== null;
};

export const deleteDatabase = (name: string): Promise<void> =>
	new Promise((resolve, reject) => {
		const request = indexedDB.deleteDatabase(name);
		request.onsuccess = () => resolve();
		request.onerror = () => reject(request.error);
	});

/** The caller holds the storage lock. */
export const clearOffline = async (): Promise<void> => {
	await refreshOff();
	await deleteDatabase(OFFLINE_DATABASE);
	for (const name of await caches.keys())
		if (name.startsWith("remit-content-")) await caches.delete(name);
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
	sessionSignal.throwIfAborted();
	const cache = await caches.open(contentCacheName(partition));
	await cache.put(key, response);
	await writeOfflineRecords({
		[`part:${partition.generation}:${key}`]: { mime },
	});
}

type ContentCommits = {
	commit<T>(partition: Partition, work: () => Promise<T>): Promise<T>;
	write<T>(partition: Partition, work: () => Promise<T>): Promise<T>;
};

interface DownloadedPart {
	response: Response;
	/** Settles after the body is on disk; absent when nothing is being saved. */
	saved?: Promise<void>;
}

export async function downloadPart(
	partition: Partition,
	url: string,
	mime: string,
	network: () => Promise<Response>,
	commits: ContentCommits,
): Promise<DownloadedPart> {
	const key = contentCacheKey(url);
	// The lookup runs after the partition fence, and the body is read after the
	// lock is released, so a fence rejection never reports and no read holds it.
	const cached = await commits.commit(partition, () =>
		readDownloadedMail(readContent(partition, key, mime)),
	);
	if (cached)
		return {
			response: new Response(await readDownloadedMail(cached.blob()), cached),
		};
	const response = await network();
	await requirePartition(partition);
	if (!admitContent(response, mime, partition)) return { response };
	return {
		response,
		saved: savePart(partition, key, mime, response.clone(), commits),
	};
}

/** Reads the body outside the lock, so a slow part never holds up the next one. */
async function savePart(
	partition: Partition,
	key: string,
	mime: string,
	response: Response,
	commits: ContentCommits,
): Promise<void> {
	const body = await response.blob();
	await commits.write(partition, () =>
		storeContent(partition, key, mime, new Response(body, response)),
	);
}

export const READING_OPERATIONS: readonly string[] = [
	"mailboxOperationsListMailboxes",
	"messageOperationsDescribeMessage",
	"threadDetailOperationsListThreadMessages",
	"threadOperationsListThreads",
	"threadOperationsSearchThreads",
	"unifiedThreadOperationsListAllThreads",
];

/** Explicit reading allowlist; settings, auth, drafts and mutations never persist. */
export const retainedReadingQuery = (
	query: Pick<Query, "queryKey">,
): boolean => {
	const first = query.queryKey[0];
	if (!first || typeof first !== "object" || !("_id" in first)) return false;
	if ("headers" in first || "body" in first) return false;
	return READING_OPERATIONS.includes(String(first._id));
};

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
	if (
		response.status !== 401 &&
		response.headers.get(BINDING_HEADER) !== "checked"
	)
		await requirePartition(binding);
	checkProvenance(response, binding);
};
