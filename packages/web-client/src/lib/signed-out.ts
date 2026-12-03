/**
 * The one place a 401 goes: the session is no longer one the server accepts,
 * so every screen shows the same signed-out notice instead of rendering empty
 * data or the fatal page. A 403 is a refusal of one resource and stays with
 * the call site that asked for it.
 *
 * A host whose short session renews from a longer login session renews it
 * instead, by leaving the document; the notice shows only when the host
 * refuses that renewal. Refusals after the renewal began join it.
 */

type SignedOutListener = (signedOut: boolean) => void;

const listeners = new Set<SignedOutListener>();
let signedOut = false;
let renew: (() => boolean) | undefined;
let leaving = false;

/** `mountApp` installs the host renewal; without one a refusal shows the notice. */
export const setSessionRenewal = (next: (() => boolean) | undefined): void => {
	renew = next;
};

export const reportSignedOut = (): void => {
	if (signedOut || leaving) return;
	leaving = renew?.() ?? false;
	if (leaving) return;
	signedOut = true;
	for (const listener of listeners) listener(true);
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
