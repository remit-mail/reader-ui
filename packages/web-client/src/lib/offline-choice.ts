import { OFFLINE_DATABASE } from "./offline-store";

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

/** The shell installs the offline runtime at boot, so a new choice reloads. */
export const chooseOffline = (choice: OfflineChoice): void => {
	localStorage.setItem(OFFLINE_CHOICE_KEY, choice);
	window.location.reload();
};

/**
 * A browser that already holds downloads chose offline before the question
 * existed. Opening the database would create it, so only a listing counts;
 * without one the browser is asked.
 */
export const holdsDownloads = async (): Promise<boolean> =>
	"databases" in indexedDB &&
	(await indexedDB.databases()).some(({ name }) => name === OFFLINE_DATABASE);
