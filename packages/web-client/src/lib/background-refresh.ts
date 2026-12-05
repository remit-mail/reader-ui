import { getRuntimeConfig } from "../runtime-config";
import {
	commitOffline,
	type Partition,
	REFRESH_OFF,
	type Refresh,
	refreshOff,
	writeOfflineRecords,
} from "./offline-store";
import { sessionSignal } from "./session";

declare global {
	interface ServiceWorkerRegistration {
		readonly periodicSync?: {
			register(tag: string, options: { minInterval: number }): Promise<void>;
			unregister(tag: string): Promise<void>;
			getTags(): Promise<string[]>;
		};
	}
}

export const REFRESH_TAG = "remit-refresh";

export const supportsBackgroundRefresh = (): boolean =>
	"periodicSync" in (globalThis.ServiceWorkerRegistration?.prototype ?? {});

async function refreshGranted(): Promise<boolean> {
	if (!supportsBackgroundRefresh()) return false;
	const permission = await navigator.permissions.query({
		name: "periodic-background-sync" as PermissionName,
	});
	return permission.state === "granted";
}

export async function syncBackgroundRefresh(
	partition: Partition,
	sessionUrl: string,
) {
	if (!(await refreshGranted()) || sessionSignal.aborted) return;
	const periodicSync = (await navigator.serviceWorker.ready).periodicSync!;
	if (sessionSignal.aborted) return;
	await commitOffline(partition, async () => {
		if (await refreshOff()) return;
		await writeOfflineRecords({
			refresh: {
				apiUrl: getRuntimeConfig().apiUrl,
				sessionUrl,
			} satisfies Refresh,
		});
		sessionSignal.throwIfAborted();
		await periodicSync.register(REFRESH_TAG, { minInterval: 86_400_000 });
	});
}

export async function unregisterBackgroundRefresh() {
	if (!(await refreshGranted())) return;
	const registration = await navigator.serviceWorker?.getRegistration();
	await registration?.periodicSync?.unregister(REFRESH_TAG);
}

export async function disableBackgroundRefresh() {
	localStorage.setItem(REFRESH_OFF, "true");
	await unregisterBackgroundRefresh();
}
