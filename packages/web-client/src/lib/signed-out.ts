/**
 * The one place a 401 goes: the session is no longer one the server accepts,
 * so every screen shows the same signed-out notice instead of rendering empty
 * data or the fatal page. A 403 is a refusal of one resource and stays with
 * the call site that asked for it.
 */

type SignedOutListener = (signedOut: boolean) => void;

const listeners = new Set<SignedOutListener>();
let signedOut = false;
let renewing = false;
let signingOut = false;

export const reportSignedOut = (): void => {
	if (signedOut) return;
	signedOut = true;
	for (const listener of listeners) listener(true);
};

/** An explicit sign-out is leaving this document: nothing renews or is kept. */
export const beginSignOut = (): void => {
	signingOut = true;
};

export const isSigningOut = (): boolean => signingOut;

/**
 * A renewal or a sign-out leaves the document, so every refusal after either
 * starts belongs to the document being left and is absorbed.
 */
export const isLeaving = (): boolean => renewing || signingOut;

/** Offline nothing renews. */
export const renewOrReportSignedOut = (
	renewSession: (() => boolean) | undefined,
): void => {
	if (isLeaving() || !navigator.onLine) return;
	renewing = renewSession?.() ?? false;
	if (!renewing) reportSignedOut();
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
	renewing = false;
	signingOut = false;
	for (const listener of listeners) listener(false);
};
