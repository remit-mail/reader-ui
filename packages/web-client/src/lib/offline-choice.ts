import { unregisterBackgroundRefresh } from "./background-refresh";
import { clearOffline, storageLock } from "./offline-store";
import { holdUpdates } from "./pwa-update";

/**
 * Whether this browser keeps mail for offline reading. The choice belongs to the
 * browser, not the account, so it lives in localStorage: the offline wipe clears
 * only IndexedDB and Cache Storage, and a sign-out keeps the answer.
 */
const OFFLINE_CHOICE_KEY = "remit:offline";

export type OfflineChoice = "yes" | "no";

export const readOfflineChoice = (): OfflineChoice | undefined => {
	const choice = localStorage.getItem(OFFLINE_CHOICE_KEY);
	return choice === "yes" || choice === "no" ? choice : undefined;
};

/**
 * The one choice-and-wipe. Under the storage lock it reads the saved answer,
 * revokes live tabs, clears, then saves the answer. A Yes, or a first answer
 * that lost the race, clears nothing and tells no one.
 */
export const wipeDownloads = (
	choice?: OfflineChoice,
	{ first = false } = {},
): Promise<void> =>
	holdUpdates(async () => {
		const cleared = await storageLock(async () => {
			if (first && readOfflineChoice()) return false;
			if (choice !== "yes") {
				const channel = new BroadcastChannel("remit-offline");
				channel.postMessage("wipe");
				channel.close();
				navigator.serviceWorker?.controller?.postMessage({
					type: "remit:offline-wipe",
				});
				await clearOffline();
			}
			if (choice) localStorage.setItem(OFFLINE_CHOICE_KEY, choice);
			return choice !== "yes";
		});
		if (cleared) await unregisterBackgroundRefresh();
	});

/** The shell installs the offline runtime at boot, so a new choice reloads. */
export const chooseOffline = async (
	choice: OfflineChoice,
	options?: { first?: boolean },
): Promise<void> => {
	await wipeDownloads(choice, options);
	window.location.reload();
};
