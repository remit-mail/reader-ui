import { createAuthClient } from "better-auth/react";
import { sessionFetch } from "../lib/session";
import { getRuntimeConfig } from "../runtime-config";

/**
 * better-auth owns identity in the Postgres-parity / local mode. It is gated
 * behind an explicit flag so the Cognito path and the existing no-auth e2e
 * bypass are untouched unless a deployment opts in.
 */
export const isBetterAuthEnabled = (): boolean =>
	getRuntimeConfig().betterAuthEnabled;

/**
 * Error code better-auth returns from `/sign-up/email` when signup is closed
 * server-side (`disableSignUp`, driven by `SELF_SIGN_UP_ENABLED`). The client
 * uses it as the single source of truth for the closed state, so the UI can
 * never drift from the server.
 */
export const SIGN_UP_DISABLED_CODE = "EMAIL_PASSWORD_SIGN_UP_DISABLED";

export const isSignUpDisabledError = (error: unknown): boolean =>
	typeof error === "object" &&
	error !== null &&
	(error as { code?: unknown }).code === SIGN_UP_DISABLED_CODE;

const HOUR_SECONDS = 60 * 60;

// Same-origin: the client calls `/api/auth/*`, which the dev proxy forwards to
// the backend's mounted better-auth handler.
//
// Only the answer to `/get-session` renews the session cookie, so a tab that
// stays in view, and never gets the focus event, asks for it as well.
export const authClient = createAuthClient({
	fetchOptions: { customFetchImpl: sessionFetch, retry: 0 },
	sessionOptions: { refetchInterval: HOUR_SECONDS },
});

export const signOutBetterAuth = async (): Promise<void> => {
	try {
		await authClient.signOut();
	} finally {
		location.replace("/");
	}
};
