import type { QueryClient } from "@tanstack/react-query";
import { syncBackgroundRefresh } from "./background-refresh";
import { externalImageBytes, requestExternalImage } from "./external-image";
import { readOfflineChoice, wipeDownloads } from "./offline-choice";
import { OFFLINE_ERROR_EVENT, OfflineUnavailableError } from "./offline-error";
import {
	clearOffline,
	commitOffline,
	downloadPart,
	OFFLINE_FORMAT,
	offlineRecord,
	type Partition,
	requirePartition,
	retainedReadingQuery,
	SAVE_FAILED,
	storageLock,
	writeOfflineRecords,
} from "./offline-store";
import { isUpdatePrepared, registerUpdateBlocker } from "./pwa-update";
import { checkSession, sessionSignal } from "./session";

export interface OfflineOptions {
	sessionUrl: string;
}

export interface OfflineState {
	partition?: Partition;
	usage?: number;
	quota?: number;
	persistent?: boolean;
}

function checkOfflineFormat(partition: Partition | undefined): void {
	if (partition && partition.format > OFFLINE_FORMAT)
		throw new Error(
			"Offline storage format changed. Remove downloads before continuing.",
		);
}

export class OfflineRuntime {
	state: OfflineState = {};
	private listeners = new Set<() => void>();
	private pending = 0;
	private partitionRead?: Promise<Partition | undefined>;
	private queryClient?: QueryClient;
	private refreshing = 0;
	private persistenceRequested = false;

	constructor(readonly options: OfflineOptions) {
		registerUpdateBlocker(() => this.pending > 0);
		navigator.serviceWorker?.addEventListener(
			"message",
			(event) => {
				if (event.data?.type === SAVE_FAILED)
					this.report(
						new OfflineUnavailableError(
							"Mail could not be saved for offline reading.",
						),
					);
			},
			{ signal: sessionSignal },
		);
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
		for (const listener of this.listeners) listener();
	}
	report = (error: unknown): void => {
		window.dispatchEvent(
			new CustomEvent(OFFLINE_ERROR_EVENT, { detail: error }),
		);
	};
	localPartition(): Promise<Partition | undefined> {
		this.partitionRead ??= offlineRecord<Partition>("partition").then(
			(stored) => {
				checkOfflineFormat(stored);
				const partition =
					stored?.format === OFFLINE_FORMAT ? stored : undefined;
				this.update({ partition });
				return partition;
			},
		);
		return this.partitionRead;
	}

	async start(client: QueryClient): Promise<void> {
		this.queryClient = client;
		await this.localPartition();
		window.addEventListener("online", this.refreshSession, {
			signal: sessionSignal,
		});
		document.addEventListener("visibilitychange", this.refreshSession, {
			signal: sessionSignal,
		});
		void this.bindSession();
		await this.storage(window.matchMedia("(display-mode: standalone)").matches);
	}

	private refreshSession = (): void => {
		if (document.visibilityState !== "visible") return;
		void this.bindSession();
	};

	private async bindSession(): Promise<void> {
		const session = await checkSession();
		if (!session || isUpdatePrepared()) return;
		const partition = await storageLock(async () => {
			if (readOfflineChoice() !== "yes") return;
			const current = await offlineRecord<Partition>("partition");
			if (current?.format === OFFLINE_FORMAT) return current;
			checkOfflineFormat(current);
			if (current) await clearOffline();
			const next = {
				key: session.partitionKey,
				generation: crypto.randomUUID(),
				format: OFFLINE_FORMAT,
			};
			await writeOfflineRecords({ partition: next });
			return next;
		});
		if (!partition) return;
		this.update({ partition });
		this.partitionRead = Promise.resolve(partition);
		await syncBackgroundRefresh(partition, this.options.sessionUrl);
	}

	async removeDownloadsAndReload(): Promise<void> {
		await wipeDownloads();
		window.location.reload();
	}

	private refuse = (error: unknown): never => {
		this.report(error);
		if (error instanceof DOMException)
			throw new OfflineUnavailableError(error.message, error);
		throw error;
	};
	commit<T>(partition: Partition, work: () => Promise<T>): Promise<T> {
		return commitOffline(partition, work).catch(this.refuse);
	}
	/** The caller reports a failure. */
	async write<T>(partition: Partition, work: () => Promise<T>): Promise<T> {
		if (isUpdatePrepared())
			throw new OfflineUnavailableError(
				"App update in progress; download was not saved",
			);
		this.pending++;
		try {
			const result = await commitOffline(partition, work);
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
		const partition = await this.localPartition();
		if (!partition) return network();
		const { response, saved } = await downloadPart(
			partition,
			url,
			mime,
			network,
			this,
		);
		if (saved) {
			this.pending++;
			void saved.catch(this.report).finally(() => {
				this.pending--;
			});
		}
		return response;
	}
	/** Binary records use the complete destination URL, including authorization queries. */
	async externalImage(
		proxyUrl: string,
		resolvedRemoteUrl: string,
	): Promise<Blob> {
		const partition = this.state.partition;
		if (!partition)
			return externalImageBytes(
				await requestExternalImage(proxyUrl, resolvedRemoteUrl),
			);
		const key = `external-image:${partition.generation}:${JSON.stringify(["external-image", resolvedRemoteUrl])}`;
		const saved = await this.commit(partition, () => offlineRecord<Blob>(key));
		if (saved && !this.refreshing) return saved;
		const bytes = await externalImageBytes(
			await requestExternalImage(proxyUrl, resolvedRemoteUrl),
			partition,
		);
		await this.write(partition, () =>
			writeOfflineRecords({ [key]: bytes }),
		).catch(this.refuse);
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
		if (!this.queryClient || !this.state.partition) return;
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
