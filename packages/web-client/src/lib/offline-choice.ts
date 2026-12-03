import { wipeDownloads } from "./offline-runtime";
import { clearOffline, storageLock } from "./offline-store";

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
 * The prompt commits only the first answer of any tab; the setting changes it.
 * Both decide under the storage lock every offline writer takes, and No wipes
 * there too. The shell installs the offline runtime at boot, so this reloads.
 */
export const chooseOffline = async (
	choice: OfflineChoice,
	{ first = false } = {},
): Promise<void> => {
	const decide = async () => {
		if (first && readOfflineChoice()) return;
		if (choice === "no") await clearOffline();
		localStorage.setItem(OFFLINE_CHOICE_KEY, choice);
	};
	if (choice === "no") await wipeDownloads(decide);
	else await storageLock(decide);
	window.location.reload();
};
