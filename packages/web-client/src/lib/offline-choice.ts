import { unregisterBackgroundRefresh } from "./background-refresh";
import { clearOffline, storageLock } from "./offline-store";
import { holdUpdates } from "./pwa-update";
import { sessionSignal } from "./session";

/**
 * Whether this browser keeps mail for offline reading. The choice belongs to the
 * browser, so it lives in localStorage until the device signs out.
 */
const OFFLINE_CHOICE_KEY = "remit:offline";

export type OfflineChoice = "yes" | "no";

export const readOfflineChoice = (): OfflineChoice | undefined => {
	const choice = localStorage.getItem(OFFLINE_CHOICE_KEY);
	return choice === "yes" || choice === "no" ? choice : undefined;
};

/**
 * The one choice-and-wipe. Under the storage lock it reads the saved answer,
 * clears downloaded mail, then saves the answer.
 */
export const wipeDownloads = (
	choice?: OfflineChoice,
	{ first = false } = {},
): Promise<void> =>
	holdUpdates(async () => {
		const cleared = await storageLock(async () => {
			sessionSignal.throwIfAborted();
			if (first && readOfflineChoice()) return false;
			if (choice !== "yes") await clearOffline();
			sessionSignal.throwIfAborted();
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
	sessionSignal.throwIfAborted();
	window.location.reload();
};
