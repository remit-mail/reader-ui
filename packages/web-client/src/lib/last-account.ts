/**
 * The account whose folder was opened last on this device. The phone's folder
 * drawer shows that account's folders while the list spans every account. It is a
 * fact about the device and not about the view, so it is in no tier of the address.
 */
const LAST_ACCOUNT_KEY = "remit:last-account";

export function readLastAccount(): string | undefined {
	try {
		return localStorage.getItem(LAST_ACCOUNT_KEY) ?? undefined;
	} catch {
		return undefined;
	}
}

export function writeLastAccount(accountId: string): void {
	try {
		localStorage.setItem(LAST_ACCOUNT_KEY, accountId);
	} catch {
		// Without storage the drawer opens on the first account.
	}
}
