import { BetterAuthShell } from "./BetterAuthShell";
import { BetterAuthAccount } from "./better-auth/BetterAuthAccount";
import {
	fetchBetterAuthToken,
	resetBetterAuthTokenCache,
	signOutBetterAuth,
} from "./better-auth-config";
import { type AuthProvider, navigateToSignIn } from "./provider";

/**
 * better-auth identity (the self-host default). Amplify is never referenced
 * from this module or anything it imports, so a build that composes only this
 * provider ships no Cognito code.
 */
export const betterAuthProvider: AuthProvider & {
	SessionGate: typeof BetterAuthShell;
} = {
	reauthenticate: () => {
		resetBetterAuthTokenCache();
		navigateToSignIn();
	},
	signOut: signOutBetterAuth,
	configure: () => {},
	getToken: fetchBetterAuthToken,
	resetToken: resetBetterAuthTokenCache,
	SessionGate: BetterAuthShell,
	Account: BetterAuthAccount,
};
