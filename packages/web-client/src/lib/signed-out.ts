/**
 * The one place a 401 goes: the session is no longer one the server accepts,
 * so every screen shows the same signed-out notice instead of rendering empty
 * data or the fatal page. A 403 is a refusal of one resource and stays with
 * the call site that asked for it.
 *
 * A host whose session lapses while its login lives on renews it first, and
 * the notice shows only when that renewal fails. One renewal a minute at most,
 * so a host that cannot renew never loops.
 */

type SignedOutListener = (signedOut: boolean) => void;

const RENEWAL_INTERVAL_MS = 60_000;

const listeners = new Set<SignedOutListener>();
let signedOut = false;
let renew: (() => Promise<boolean>) | undefined;
let renewing = false;
let renewedAt = Number.NEGATIVE_INFINITY;

/** `mountApp` installs the host's renewal; without one a 401 shows the notice at once. */
export const setSessionRenewal = (
	renewal: (() => Promise<boolean>) | undefined,
): void => {
	renew = renewal;
};

const showSignedOut = (): void => {
	if (signedOut) return;
	signedOut = true;
	for (const listener of listeners) listener(true);
};

export const reportSignedOut = (): void => {
	if (signedOut || renewing) return;
	const now = Date.now();
	if (!renew || now - renewedAt < RENEWAL_INTERVAL_MS) {
		showSignedOut();
		return;
	}
	renewing = true;
	renewedAt = now;
	void renew()
		.catch(() => false)
		.then((renewed) => {
			renewing = false;
			if (!renewed) showSignedOut();
		});
};

export const isSignedOut = (): boolean => signedOut;

export const subscribeSignedOut = (
	listener: SignedOutListener,
): (() => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

/** Forgets a reported sign-out, once the reader is signing back in. */
export const resetSignedOut = (): void => {
	signedOut = false;
	for (const listener of listeners) listener(false);
};
