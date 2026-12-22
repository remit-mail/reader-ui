export const sessionStore = (): Storage | null => {
	try {
		return globalThis.sessionStorage ?? null;
	} catch {
		return null;
	}
};

export const STALE_BUILD_RELOAD_KEY_PREFIX = "remit.stale-build-reload:";

export type ReloadGuard = Pick<Storage, "getItem" | "setItem">;

/** True the first time this tab claims its one reload for `mismatch`. */
export const claimReload = (guard: ReloadGuard, mismatch: string): boolean => {
	const key = `${STALE_BUILD_RELOAD_KEY_PREFIX}${mismatch}`;
	if (guard.getItem(key) !== null) return false;
	guard.setItem(key, String(Date.now()));
	return true;
};
