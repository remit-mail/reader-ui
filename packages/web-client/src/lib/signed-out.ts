/**
 * The one place a 401 goes: the session is no longer one the server accepts,
 * so every screen shows the same signed-out notice instead of rendering empty
 * data or the fatal page. A 403 is a refusal of one resource and stays with
 * the call site that asked for it.
 *
 * Every refusal takes one path: check the session again, renew it if the
 * server refused it, and show the notice only when that renewal fails. A host
 * renews at most once a minute, so one that cannot renew never loops. Offline,
 * nothing renews and the notice stays down.
 */

type SignedOutListener = (signedOut: boolean) => void;

export interface SessionRecovery {
	/** Reads the session again; false only when the server refused it. */
	verify?: () => Promise<boolean>;
	/** The host's renewal from its login session; true when it renewed. */
	renew?: () => Promise<boolean>;
}

const RENEWAL_INTERVAL_MS = 60_000;

const listeners = new Set<SignedOutListener>();
let signedOut = false;
let recovery: SessionRecovery = {};
let recovering: Promise<void> | undefined;
let renewedAt = Number.NEGATIVE_INFINITY;

/** `mountApp` installs these; with neither, a refusal shows the notice at once. */
export const setSessionRecovery = (next: SessionRecovery): void => {
	recovery = next;
};

const showSignedOut = (): void => {
	if (signedOut) return;
	signedOut = true;
	for (const listener of listeners) listener(true);
};

const recover = async ({
	verify,
	renew,
}: SessionRecovery): Promise<boolean> => {
	if (navigator.onLine === false) return true;
	if (verify && (await verify())) return true;
	if (!renew || Date.now() - renewedAt < RENEWAL_INTERVAL_MS) return false;
	renewedAt = Date.now();
	return (await renew()) && (verify ? verify() : true);
};

/**
 * Settles once the session was checked again and, if refused, renewed. Calls
 * during a recovery share it. The verify a recovery starts joins one already
 * running, so a refusal found by `verify` itself reads the session only once.
 */
export const recoverSession = (): Promise<void> => {
	if (signedOut) return Promise.resolve();
	if (!recovery.verify && !recovery.renew) {
		showSignedOut();
		return Promise.resolve();
	}
	recovering ??= recover(recovery)
		.catch(() => false)
		.then((recovered) => {
			recovering = undefined;
			if (!recovered) showSignedOut();
		});
	return recovering;
};

export const reportSignedOut = (): void => {
	void recoverSession();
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
