import { onlineManager } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef } from "react";
import { renew } from "../lib/session";
import { BetterAuthShell } from "./BetterAuthShell";
import { BetterAuthAccount } from "./better-auth/BetterAuthAccount";
import { authClient, signOutBetterAuth } from "./better-auth-config";
import type { AuthProvider } from "./provider";
import { classifySessionQuery } from "./session-state";

/**
 * Keeps the session lookup running, because only its answer renews the cookie.
 * Remembered offline reading mounts no gate, and a phone shows no account menu.
 *
 * A session that ended under the open app leads to the sign-in page the way a
 * 401 does.
 */
const BetterAuthProvider = ({ children }: { children: ReactNode }) => {
	const { refetch, ...session } = authClient.useSession();
	const { kind } = classifySessionQuery(session);
	const held = useRef(false);
	useEffect(() => {
		if (kind === "active") held.current = true;
		else if (held.current) renew();
	}, [kind]);
	// better-auth hears when the device is back online, not when the server answers again.
	useEffect(
		() =>
			onlineManager.subscribe((online) => {
				if (online) void refetch();
			}),
		[refetch],
	);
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
