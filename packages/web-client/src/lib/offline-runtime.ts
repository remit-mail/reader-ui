import { onlineManager, type QueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { scheduledSaveCount } from "../hooks/useSaveDraft";
import { syncBackgroundRefresh } from "./background-refresh";
import { externalImageBytes, requestExternalImage } from "./external-image";
import { readOfflineChoice, wipeDownloads } from "./offline-choice";
import { OFFLINE_ERROR_EVENT, OfflineUnavailableError } from "./offline-error";
import {
	BINDING_MIRROR,
	clearOffline,
	commitOffline,
	downloadPart,
	OFFLINE_FORMAT,
	offlineRecord,
	type Partition,
	readSession,
	requirePartition,
	retainedReadingQuery,
	SAVE_FAILED,
	samePartition,
	storageLock,
	writeOfflineRecord,
} from "./offline-store";
import {
	holdUpdates,
	isUpdatePrepared,
	registerUpdateBlocker,
} from "./pwa-update";
import { reportSignedOut, resetSignedOut } from "./signed-out";

export interface OfflineOptions {
	sessionUrl: string;
	reauthenticate(): void;
	/**
	 * Renew a lapsed session from the login session by leaving the document,
	 * returning whether it left; the host guards its own reload loops. Called
	 * once per refused session check; false shows the signed-out notice.
	 */
	renewSession?: () => boolean;
}
export interface OfflineState {
	partition?: Partition;
	verified: boolean;
	session?:
		| { status: "ready" | "signedOut" | "offline" }
		| { status: "failed"; error: unknown };
	usage?: number;
	quota?: number;
	persistent?: boolean;
}
const mirroredPartition = z.object({
	key: z.string().min(1),
	generation: z.string().min(1),
	format: z.literal(OFFLINE_FORMAT),
	epoch: z.string().min(1),
});
/** Missing, malformed or another format means no remembered binding. */
const readMirror = (): Partition | undefined => {
	const raw = localStorage.getItem(BINDING_MIRROR);
	if (!raw) return undefined;
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return undefined;
	}
	const parsed = mirroredPartition.safeParse(value);
	return parsed.success ? parsed.data : undefined;
};
const formatChanged = () =>
	new Error(
		"Offline storage format changed. Remove downloads before continuing.",
	);
export class OfflineRuntime {
	state: OfflineState = { verified: false, partition: readMirror() };
	private listeners = new Set<() => void>();
	private channel = new BroadcastChannel("remit-offline");
	private pending = 0;
	private verifying?: Promise<boolean>;
	private starting?: Promise<void>;
	private revoked = false;
	private queryClient?: QueryClient;
	private refreshing = 0;
	private persistenceRequested = false;
	private mirrored = this.state.partition;
	constructor(readonly options: OfflineOptions) {
		onlineManager.setOnline(navigator.onLine);
		registerUpdateBlocker(
			() => this.pending > 0 || this.verifying !== undefined,
		);
		// A number N means formats below N were wiped.
		this.channel.onmessage = ({ data }) => {
			if (typeof data !== "number" || data > OFFLINE_FORMAT) this.revoke();
		};
		navigator.serviceWorker?.addEventListener("message", (event) => {
			if (event.data?.type === "remit:offline-revoked") this.revoke();
			if (event.data?.type === SAVE_FAILED)
				this.report(
					new OfflineUnavailableError(
						"Mail could not be saved for offline reading.",
					),
				);
		});
	}
	subscribe = (listener: () => void): (() => void) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	};
	snapshot = (): OfflineState => this.state;
	private update(patch: Partial<OfflineState>) {
		this.state = { ...this.state, ...patch };
		this.mirror();
		for (const listener of this.listeners) listener();
	}
	private mirror() {
		const { partition, verified } = this.state;
		// Another tab may have verified a new binding since this one was stored.
		if (
			!partition &&
			this.mirrored &&
			samePartition(readMirror(), this.mirrored)
		)
			localStorage.removeItem(BINDING_MIRROR);
		if (partition && (!verified || partition === this.mirrored)) return;
		if (partition)
			localStorage.setItem(BINDING_MIRROR, JSON.stringify(partition));
		this.mirrored = partition;
	}
	report = (error: unknown): void => {
		window.dispatchEvent(
			new CustomEvent(OFFLINE_ERROR_EVENT, { detail: error }),
		);
	};
	/** A revoked tab sends nothing and accepts no late answer. */
	requireLive(): void {
		if (this.revoked)
			throw new OfflineUnavailableError(
				"Downloads were removed. Reopen the app.",
			);
	}
	/** Has a check in flight, so a caller can act on its verdict. */
	get checking(): Promise<boolean> | undefined {
		return this.verifying;
	}
	/** Downloads were removed elsewhere: forget the partition and the cache. */
	revoke = (): void => {
		this.revoked = true;
		void this.revokeMemory();
	};
	private async revokeMemory() {
		this.update({ verified: false, partition: undefined });
		await this.queryClient?.cancelQueries();
		// Mounted views drop what they show; a revoked tab sends no refetch.
		await this.queryClient?.resetQueries();
		this.queryClient?.clear();
	}
	start(queryClient: QueryClient): Promise<void> {
		this.starting ??= this.startNow(queryClient);
		return this.starting;
	}
	private async startNow(queryClient: QueryClient): Promise<void> {
		this.queryClient = queryClient;
		// Late mutation rollbacks still hold this client after a wipe. Keep its
		// cache empty until the required fresh-document navigation.
		queryClient.getQueryCache().subscribe((event) => {
			if (this.revoked && event.type === "added")
				queryClient.getQueryCache().remove(event.query);
		});
		const stored = await offlineRecord<Partition>("partition");
		if (stored && stored.format > OFFLINE_FORMAT) throw formatChanged();
		if (this.revoked) return;
		const remembered = this.state.partition;
		if (remembered && !samePartition(stored, remembered)) {
			this.revoked = true;
			await this.revokeMemory();
			return;
		}
		window.addEventListener("offline", () =>
			this.update({ verified: false, session: { status: "offline" } }),
		);
		window.addEventListener("online", () => {
			void (this.verifying ?? Promise.resolve()).then(this.verify);
		});
		await this.verify();
		void this.storage(
			window.matchMedia("(display-mode: standalone)").matches,
		).catch(this.report);
	}
	verify = (): Promise<boolean> => {
		this.verifying ??= this.verifyNow()
			.catch((error: unknown) => {
				this.update({ session: { status: "failed", error } });
				this.report(error);
				return false;
			})
			.finally(() => {
				this.verifying = undefined;
			});
		return this.verifying;
	};
	private async verifyNow(): Promise<boolean> {
		if (!navigator.onLine) {
			this.update({ session: { status: "offline" } });
			return false;
		}
		if (this.revoked) return false;
		// The update reloads this document, so the check only renews a refused
		// session and leaves storage alone.
		if (isUpdatePrepared()) {
			const session = await readSession(this.options.sessionUrl);
			if (!session && !this.revoked) this.refuse();
			return false;
		}
		const wasVerified = this.state.verified;
		this.update({ verified: false });
		let wiped = false;
		const epoch = await storageLock(async () => {
			// Only this lock creates storage from nothing; a wipe or a No fences it.
			if (this.revoked || readOfflineChoice() !== "yes") return undefined;
			const stored = await offlineRecord<Partition>("partition");
			if (stored && stored.format < OFFLINE_FORMAT) {
				await clearOffline();
				wiped = true;
			}
			const existing = await offlineRecord<string>("epoch");
			if (existing) return existing;
			const epoch = crypto.randomUUID();
			await writeOfflineRecord("epoch", epoch);
			return epoch;
		});
		if (!epoch) return false;
		if (wiped) this.channel.postMessage(OFFLINE_FORMAT);
		const observed = await offlineRecord<Partition>("partition");
		if (
			this.state.partition &&
			!samePartition(observed, this.state.partition)
		) {
			this.revoked = true;
			await this.revokeMemory();
			return false;
		}
		const session = await readSession(this.options.sessionUrl);
		if (this.revoked) return false;
		if (!session) {
			this.refuse();
			return false;
		}
		const unchanged = await offlineRecord<Partition>("partition");
		if (observed && !samePartition(unchanged, observed)) return false;
		const previous = await offlineRecord<Partition>("partition");
		if (previous && previous.format !== OFFLINE_FORMAT) throw formatChanged();
		if (previous && previous.key !== session.partitionKey) {
			// A fresh document also isolates late mutation rollback callbacks that
			// still hold the old QueryClient. Never bind that client to a new tenant.
			await this.removeDownloads();
			this.options.reauthenticate();
			return false;
		}
		const partition = await storageLock(async () => {
			if ((await offlineRecord<string>("epoch")) !== epoch)
				throw new Error("Downloads were removed while verifying identity");
			const current = await offlineRecord<Partition>("partition");
			if (current && current.format !== OFFLINE_FORMAT) throw formatChanged();
			if (
				current &&
				(current.key !== session.partitionKey || current.epoch !== epoch)
			)
				throw new Error("Session changed in another tab");
			const next = current ?? {
				key: session.partitionKey,
				generation: crypto.randomUUID(),
				format: OFFLINE_FORMAT,
				epoch,
			};
			await writeOfflineRecord("partition", next);
			return next;
		});
		if (this.revoked) return false;
		this.update({ partition, verified: true, session: { status: "ready" } });
		resetSignedOut();
		sessionConfirmed();
		if (!wasVerified) window.dispatchEvent(new Event("remit:session-verified"));
		void syncBackgroundRefresh(partition, this.options.sessionUrl).catch(
			this.report,
		);
		return true;
	}
	private refuse() {
		this.update({ verified: false, session: { status: "signedOut" } });
		if (navigator.onLine && !requestRenewal()) reportSignedOut();
	}
	/** Runs even while an update is prepared: the wipe holds the update. */
	async removeDownloads(): Promise<void> {
		this.revoked = true;
		// Keep the error-banner owner mounted until the wipe commits.
		this.update({ verified: false });
		await wipeDownloads();
		await this.revokeMemory();
	}
	async removeDownloadsAndReload(): Promise<void> {
		await this.removeDownloads();
		window.location.reload();
	}
	/**
	 * Capture the generation at request start, never at completion. A GET goes
	 * out at once under the remembered binding; the worker checks a bound
	 * reading against storage. A write waits for the shared check and the
	 * storage check.
	 */
	async authorizeNetwork(method: string): Promise<Partition | undefined> {
		this.requireLive();
		if (method === "GET") return this.state.partition;
		// A refused check renews or shows the notice, and the write fails either way.
		if (!this.state.verified && navigator.onLine && !this.revoked)
			await this.verify();
		const partition = this.state.partition;
		if (!partition || !this.state.verified || !navigator.onLine)
			throw new OfflineUnavailableError(
				`Session unverified: ${method} unavailable. Downloaded mail is read-only.`,
			);
		await requirePartition(partition);
		return partition;
	}
	async commit<T>(partition: Partition, work: () => Promise<T>): Promise<T> {
		try {
			return await commitOffline(partition, work);
		} catch (error) {
			this.report(error);
			if (error instanceof DOMException)
				throw new OfflineUnavailableError(error.message, error);
			throw error;
		}
	}
	async write<T>(partition: Partition, work: () => Promise<T>): Promise<T> {
		if (isUpdatePrepared())
			throw new OfflineUnavailableError(
				"App update in progress; download was not saved",
			);
		this.pending++;
		try {
			const result = await this.commit(partition, work);
			void this.storage(!this.persistenceRequested).catch(this.report);
			return result;
		} finally {
			this.pending--;
		}
	}
	async content(
		url: string,
		mime: string,
		network: () => Promise<Response>,
	): Promise<Response> {
		const partition = this.state.partition;
		if (!partition)
			throw new OfflineUnavailableError("No remembered offline identity");
		return downloadPart(
			partition,
			url,
			mime,
			() => this.authorizeNetwork("GET").then(network),
			this,
		);
	}
	/**
	 * Binary records use the complete destination URL, including authorization
	 * queries. Nothing reaches the proxy once the image grant's signal aborts.
	 */
	async externalImage(
		proxyUrl: string,
		resolvedRemoteUrl: string,
		signal: AbortSignal,
	): Promise<Blob> {
		const partition = this.state.partition;
		if (!partition)
			throw new OfflineUnavailableError("No remembered offline identity");
		const key = `external-image:${partition.generation}:${JSON.stringify(["external-image", resolvedRemoteUrl])}`;
		const saved = await this.commit(partition, () => offlineRecord<Blob>(key));
		if (saved && !this.refreshing) return saved;
		await this.authorizeNetwork("POST");
		signal.throwIfAborted();
		const bytes = await externalImageBytes(
			await requestExternalImage(proxyUrl, resolvedRemoteUrl, signal),
			partition,
		);
		await this.write(partition, () => writeOfflineRecord(key, bytes));
		await requirePartition(partition);
		return bytes;
	}
	async storage(requestPersistence = false): Promise<void> {
		if (requestPersistence) this.persistenceRequested = true;
		const persistent = requestPersistence
			? await navigator.storage.persist()
			: await navigator.storage.persisted();
		const { usage, quota } = await navigator.storage.estimate();
		this.update({ persistent, usage, quota });
	}
	async refreshReading(): Promise<void> {
		if (!this.queryClient || !this.state.verified) return;
		await this.queryClient.refetchQueries({
			type: "active",
			predicate: (query) =>
				retainedReadingQuery(query) && query.queryKey[0] !== "messages",
		});
		this.refreshing++;
		try {
			await this.queryClient.refetchQueries({
				type: "active",
				predicate: (query) => query.queryKey[0] === "messages",
			});
		} finally {
			this.refreshing--;
		}
	}
}
let offered: OfflineOptions | undefined;
/**
 * The host offers offline mail, so a sign-out wipes even where this browser
 * declined, and a refused session renews without the runtime.
 */
export const offerOffline = (options: OfflineOptions): void => {
	offered = options;
};
export const offeredOffline = (): OfflineOptions | undefined => offered;

let left = false;
let signingOut = false;

/** A renewal or a sign-out is leaving this document; its refusals change nothing. */
export const isLeaving = (): boolean => left || signingOut;

const sessionConfirmed = (): void => {
	left = false;
	signingOut = false;
};

/**
 * The one renewal gate. True means a renewal is under way or not needed yet:
 * one already left this document, a sign-out is in progress, or a scheduled
 * draft save will fire within its debounce and bring its own refusal back
 * here once its edits are kept. False means renewal refused and the caller
 * shows the notice.
 */
export const requestRenewal = (): boolean => {
	if (isLeaving() || scheduledSaveCount() > 0) return true;
	left = offered?.renewSession?.() ?? false;
	return left;
};

let pinned: string | undefined;
let pinSettled = false;
const pinListeners = new Set<() => void>();
const pin = (key: string | undefined): void => {
	pinned = key;
	for (const listener of pinListeners) listener();
};

/** Without the runtime, the partition this document's first session check returned. */
export const pinnedPartition = (): string | undefined => pinned;

/** Whether this document's first session check has settled, pinned or not. */
export const pinCheckSettled = (): boolean => pinSettled;

export const subscribePinnedPartition = (
	listener: () => void,
): (() => void) => {
	pinListeners.add(listener);
	return () => {
		pinListeners.delete(listener);
	};
};

/** The partition draft edits are kept under: the runtime's verified one, or the pinned one. */
export const verifiedPartitionKey = (): string | undefined =>
	runtime
		? runtime.state.verified
			? runtime.state.partition?.key
			: undefined
		: pinned;

let checking: Promise<string | null> | undefined;

/**
 * One read of the session at a time, shared by every caller. The first
 * partition is pinned; a different one later drops the kept edits and
 * reauthenticates, as the runtime does on a partition change.
 */
export const checkSession = (): Promise<string | null> => {
	const options = offered;
	if (!options) return Promise.resolve(null);
	checking ??= readSession(options.sessionUrl)
		.then((session) => {
			if (!session) return null;
			sessionConfirmed();
			if (pinned && pinned !== session.partitionKey) {
				dropUnsavedDrafts();
				pin(undefined);
				options.reauthenticate();
				return session.partitionKey;
			}
			pin(session.partitionKey);
			return session.partitionKey;
		})
		.finally(() => {
			checking = undefined;
			if (pinSettled) return;
			pinSettled = true;
			for (const listener of pinListeners) listener();
		});
	return checking;
};

export const UNSAVED_DRAFT = "remit:unsaved-draft:";
const SIGNED_OUT_AT = "remit-signed-out-at";

/** When this browser last signed out explicitly, 0 if never or unreadable. */
export const signedOutAt = (): number => {
	try {
		return Number(window.localStorage.getItem(SIGNED_OUT_AT)) || 0;
	} catch {
		return 0;
	}
};

const dropUnsavedDrafts = (): void => {
	try {
		for (const key of Object.keys(window.sessionStorage))
			if (key.startsWith(UNSAVED_DRAFT)) window.sessionStorage.removeItem(key);
	} catch {
		return;
	}
};

const recordSignOut = (): void => {
	try {
		window.localStorage.setItem(SIGNED_OUT_AT, String(Date.now()));
	} catch {
		return;
	}
};

/** Always reaches the host logout; a failed wipe rejects after it. */
export const signOutAndWipe = (
	signOut: () => void | Promise<void>,
): Promise<void> =>
	holdUpdates(async () => {
		signingOut = true;
		try {
			recordSignOut();
			dropUnsavedDrafts();
			if (runtime) await runtime.removeDownloads();
			else if (offered) await wipeDownloads();
		} finally {
			await signOut();
		}
	});

let runtime: OfflineRuntime | undefined;
export const getOfflineRuntime = (): OfflineRuntime | undefined => runtime;
export const installOfflineRuntime = (
	options: OfflineOptions,
): OfflineRuntime => {
	runtime = new OfflineRuntime(options);
	return runtime;
};
export const fetchOfflineContent = (
	url: string,
	mime: string,
	network: () => Promise<Response>,
): Promise<Response> =>
	runtime ? runtime.content(url, mime, network) : network();
