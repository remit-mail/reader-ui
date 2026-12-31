import { onlineManager } from "@tanstack/react-query";
import { syncBackgroundRefresh } from "./background-refresh";
import { externalImageBytes, requestExternalImage } from "./external-image";
import { readOfflineChoice, wipeDownloads } from "./offline-choice";
import { OfflineUnavailableError } from "./offline-error";
import {
	clearOffline,
	commitOffline,
	downloadPart,
	OFFLINE_FORMAT,
	offlineRecord,
	type Partition,
	requirePartition,
	SAVE_FAILED,
	storageLock,
	writeOfflineRecords,
} from "./offline-store";
import { holdUpdates, isUpdatePrepared } from "./pwa-update";
import {
	checkSession,
	serverAnswers,
	sessionSignal,
	watchServer,
} from "./session";

/** While the server gives no answer, an open page asks again. Each wait is twice the one before. */
const FIRST_WAIT = 5_000;
const MAX_ASKS = 10;

export interface OfflineOptions {
	sessionUrl: string;
}

export interface OfflineState {
	partition?: Partition;
	usage?: number;
}

function checkOfflineFormat(partition: Partition | undefined): void {
	if (partition && partition.format > OFFLINE_FORMAT)
		throw new Error(
			"Offline storage format changed. Remove downloads before continuing.",
		);
}

export class OfflineRuntime {
	state: OfflineState = {};
	private reporter?: (error: unknown) => void;
	private unreported: unknown[] = [];
	private disposal = new AbortController();
	private signal = AbortSignal.any([sessionSignal, this.disposal.signal]);
	private listeners = new Set<() => void>();
	private partitionRead?: Promise<Partition | undefined>;
	private persistenceRequested = false;
	private asking?: ReturnType<typeof setTimeout>;

	constructor(readonly options: OfflineOptions) {
		watchServer(this.followServer);
		// A device that is back online can still be without the server.
		onlineManager.setEventListener((setOnline) => {
			const isBack = () => setOnline(serverAnswers());
			const isGone = () => setOnline(false);
			window.addEventListener("online", isBack);
			window.addEventListener("offline", isGone);
			return () => {
				window.removeEventListener("online", isBack);
				window.removeEventListener("offline", isGone);
			};
		});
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
			{ signal: this.signal },
		);
	}

	dispose(): void {
		this.disposal.abort();
		clearTimeout(this.asking);
		watchServer(undefined);
	}

	private followServer = (answers: boolean): void => {
		this.askAgain();
		onlineManager.setOnline(answers && navigator.onLine);
	};

	private askAgain(asks = 0): void {
		clearTimeout(this.asking);
		if (serverAnswers() || asks === MAX_ASKS) return;
		this.asking = setTimeout(
			() => {
				if (document.visibilityState === "visible") void this.bindSession();
				this.askAgain(asks + 1);
			},
			FIRST_WAIT * 2 ** asks,
		);
	}

	/** Errors from before the page has a banner wait for it. */
	report = (error: unknown): void => {
		if (this.reporter) this.reporter(error);
		else this.unreported.push(error);
	};
	attachReporter(reporter: (error: unknown) => void): () => void {
		this.reporter = reporter;
		for (const error of this.unreported.splice(0)) reporter(error);
		return () => {
			this.reporter = undefined;
		};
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

	async start(): Promise<void> {
		await this.localPartition();
		window.addEventListener("online", this.refreshSession, {
			signal: this.signal,
		});
		document.addEventListener("visibilitychange", this.refreshSession, {
			signal: this.signal,
		});
		void this.bindSession().catch(this.report);
		await this.storage(window.matchMedia("(display-mode: standalone)").matches);
	}

	private refreshSession = (): void => {
		if (document.visibilityState !== "visible") return;
		void this.bindSession();
		this.askAgain();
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
		const result = await holdUpdates(() => commitOffline(partition, work));
		void this.storage(!this.persistenceRequested).catch(this.report);
		return result;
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
		saved?.catch(this.report);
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
		if (saved) return saved;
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
		if (requestPersistence) {
			this.persistenceRequested = true;
			await navigator.storage.persist();
		}
		const { usage } = await navigator.storage.estimate();
		this.update({ usage });
	}
}
let runtime: OfflineRuntime | undefined;
export const getOfflineRuntime = (): OfflineRuntime | undefined => runtime;
/** Without options, the page has no runtime. */
export const installOfflineRuntime = (
	options?: OfflineOptions,
): OfflineRuntime | undefined => {
	runtime?.dispose();
	runtime = options && new OfflineRuntime(options);
	return runtime;
};
export const fetchOfflineContent = (
	url: string,
	mime: string,
	network: () => Promise<Response>,
): Promise<Response> =>
	runtime ? runtime.content(url, mime, network) : network();
