import type { ReactNode } from "react";
import { BetterAuthShell } from "./BetterAuthShell";
import { BetterAuthAccount } from "./better-auth/BetterAuthAccount";
import { authClient, signOutBetterAuth } from "./better-auth-config";
import type { AuthProvider } from "./provider";

/**
 * Keeps the session lookup running, because only its answer renews the cookie.
 * Remembered offline reading mounts no gate, and a phone shows no account menu.
 */
const BetterAuthProvider = ({ children }: { children: ReactNode }) => {
	authClient.useSession();
	return <>{children}</>;
};

/**
 * better-auth identity (the self-host default). Amplify is never referenced
 * from this module or anything it imports, so a build that composes only this
 * provider ships no Cognito code. The browser sends the session cookie with
 * every request, so there is no token to present.
 */
export const betterAuthProvider: AuthProvider & {
	Provider: typeof BetterAuthProvider;
	SessionGate: typeof BetterAuthShell;
} = {
	signOut: signOutBetterAuth,
	configure: () => {},
	getToken: async () => null,
	Provider: BetterAuthProvider,
	SessionGate: BetterAuthShell,
	Account: BetterAuthAccount,
};
