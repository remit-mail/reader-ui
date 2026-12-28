import { unregisterBackgroundRefresh } from "./background-refresh";
import { clearOffline, storageLock } from "./offline-store";
import { canUpdate, holdUpdates } from "./pwa-update";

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
			if (first && readOfflineChoice()) return false;
			if (choice !== "yes") await clearOffline();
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

/**
 * A host that went back to a release from before the service worker cannot
 * replace the one this browser keeps, and the app it keeps asks for answers
 * that the older server does not have. The browser then lets go of both, with
 * the saved mail, and opens the app that the host serves. Without a connection
 * there is no answer, and the kept app stays.
 */
export const leaveWhenHostHasNoWorker = async (): Promise<void> => {
	const worker = await fetch("/sw.js", { cache: "no-cache" }).catch(
		() => undefined,
	);
	if (worker?.status !== 404 || !canUpdate()) return;
	await wipeDownloads();
	const registration = await navigator.serviceWorker.getRegistration();
	await registration?.unregister();
	if (canUpdate()) window.location.reload();
};
