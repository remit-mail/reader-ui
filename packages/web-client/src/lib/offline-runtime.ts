import { onlineManager, type QueryClient } from "@tanstack/react-query";
import type {
	PersistedClient,
	Persister,
} from "@tanstack/react-query-persist-client";
import { syncBackgroundRefresh } from "./background-refresh";
import {
	describeClientError,
	reportClientError,
	sendKeptReport,
} from "./client-error-beacon";
import { externalImageBytes, requestExternalImage } from "./external-image";
import { readOfflineChoice, wipeDownloads } from "./offline-choice";
import { OFFLINE_ERROR_EVENT, OfflineUnavailableError } from "./offline-error";
import {
	clearOffline,
	commitOffline,
	currentPartition,
	downloadPart,
	OFFLINE_FORMAT,
	offlineRecord,
	type Partition,
	persistQueries,
	readSession,
	requirePartition,
	retainedReadingQuery,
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
/** Lives in the mail database, so every wipe removes it. */
const SIGNED_OUT_REPORT = "signed-out-report";
const formatChanged = () =>
	new Error(
		"Offline storage format changed. Remove downloads before continuing.",
	);
export class OfflineRuntime {
	state: OfflineState = { verified: false };
	private listeners = new Set<() => void>();
	private channel = new BroadcastChannel("remit-offline");
	private pending = 0;
	private verifying?: Promise<boolean>;
	private starting?: Promise<void>;
	private revoked = false;
	private queryClient?: QueryClient;
	private refreshing = 0;
	private persistenceRequested = false;
	constructor(readonly options: OfflineOptions) {
		registerUpdateBlocker(
			() => this.pending > 0 || this.verifying !== undefined,
		);
		const revoked = () => {
			this.revoked = true;
			void this.revokeMemory();
		};
		// A number N means formats below N were wiped.
		this.channel.onmessage = ({ data }) => {
			if (typeof data !== "number" || data > OFFLINE_FORMAT) revoked();
		};
		navigator.serviceWorker?.addEventListener("message", (event) => {
			if (event.data?.type === "remit:offline-revoked") revoked();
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
		onlineManager.setOnline(this.state.verified && navigator.onLine);
		for (const listener of this.listeners) listener();
	}
	report = (error: unknown): void => {
		window.dispatchEvent(
			new CustomEvent(OFFLINE_ERROR_EVENT, { detail: error }),
		);
	};
	private async revokeMemory() {
		this.update({ verified: false, partition: undefined });
		await this.queryClient?.cancelQueries();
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
		if (this.revoked) return;
		if (stored && stored.format > OFFLINE_FORMAT) throw formatChanged();
		const partition = stored?.format === OFFLINE_FORMAT ? stored : undefined;
		if (partition) await requirePartition(partition);
		if (this.revoked) return;
		this.update({ partition });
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
		if (this.revoked || isUpdatePrepared()) return false;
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
		const session = await readSession(
			this.options.sessionUrl,
			(status) => observed && this.keepSignedOutReport(observed, status),
		);
		if (this.revoked) return false;
		if (!session) {
			this.update({ session: { status: "signedOut" } });
			if (navigator.onLine && !this.options.renewSession?.()) reportSignedOut();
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
		const { partition, kept } = await storageLock(async () => {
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
			// The original partition is back: this tab claims the expiry report.
			const kept = await offlineRecord<object>(SIGNED_OUT_REPORT);
			if (kept) await writeOfflineRecord(SIGNED_OUT_REPORT, undefined);
			return { partition: next, kept };
		});
		if (this.revoked) return false;
		this.update({ partition, verified: true, session: { status: "ready" } });
		resetSignedOut();
		sendKeptReport(kept);
		if (!wasVerified) window.dispatchEvent(new Event("remit:session-verified"));
		void syncBackgroundRefresh(partition, this.options.sessionUrl).catch(
			this.report,
		);
		return true;
	}
	/**
	 * Keeps the first expiry report in the partition it happened in, fenced like
	 * verification, so the wipe of sign-out or a tenant change removes it. A
	 * failed save never stops the refusal from renewing or showing the notice.
	 */
	private keepSignedOutReport(partition: Partition, status: number) {
		const report = describeClientError("signedOut", status);
		return storageLock(async () => {
			if (!(await currentPartition(partition))) return;
			if (await offlineRecord(SIGNED_OUT_REPORT)) return;
			await writeOfflineRecord(SIGNED_OUT_REPORT, report);
		}).catch(this.report);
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
	/** Capture the generation at request start, never at completion. */
	async authorizeNetwork(method: string): Promise<Partition> {
		// A request in an unverified window, such as after continuing to read,
		// checks the session first. A refused check renews or shows the notice,
		// and this request fails either way.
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
	/** `cachedContent` marks a read of a downloaded mail part, which also reaches the error beacon. */
	async commit<T>(
		partition: Partition,
		work: () => Promise<T>,
		cachedContent = false,
	): Promise<T> {
		try {
			return await commitOffline(partition, work);
		} catch (error) {
			this.report(error);
			if (cachedContent) reportClientError("offlineContent");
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
	persister(partition: Partition): Persister {
		return {
			persistClient: (client) =>
				this.write(partition, () => persistQueries(partition, client)),
			restoreClient: () =>
				commitOffline(partition, () =>
					offlineRecord<PersistedClient>(`queries:${partition.generation}`),
				),
			removeClient: () => {
				this.report(
					new Error(
						"Offline storage is incompatible or unavailable. Remove downloads explicitly to reset it.",
					),
				);
			},
		};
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
	/** Binary records use the complete destination URL, including authorization queries. */
	async externalImage(
		proxyUrl: string,
		resolvedRemoteUrl: string,
	): Promise<Blob> {
		const partition = this.state.partition;
		if (!partition)
			throw new OfflineUnavailableError("No remembered offline identity");
		const key = `external-image:${partition.generation}:${JSON.stringify(["external-image", resolvedRemoteUrl])}`;
		const saved = await this.commit(partition, () => offlineRecord<Blob>(key));
		if (saved && !this.refreshing) return saved;
		await this.authorizeNetwork("POST");
		const bytes = await externalImageBytes(
			await requestExternalImage(proxyUrl, resolvedRemoteUrl),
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
let offered = false;
/** The host offers offline mail, so a sign-out wipes even where this browser declined. */
export const offerOffline = (): void => {
	offered = true;
};

/** Always reaches the host logout; a failed wipe rejects after it. */
export const signOutAndWipe = (
	signOut: () => void | Promise<void>,
): Promise<void> =>
	holdUpdates(async () => {
		try {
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
