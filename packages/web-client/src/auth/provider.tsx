import {
	createContext,
	type FC,
	type ReactNode,
	useContext,
	useMemo,
} from "react";

import { signOut } from "../lib/session";

/**
 * The auth-integration seam. A deployment composes the web client against
 * exactly one provider — the identity system it runs — and never ships the
 * others. `mountApp` receives the chosen provider and publishes it here; the
 * app shell and every screen read it through `useAuthProvider`, so no surface
 * imports a specific identity system directly.
 */
export interface AuthAccount {
	email: string | null;
	signOut: () => void | Promise<void>;
}

export interface AuthAccountProps {
	children: (account: AuthAccount) => ReactNode;
	/** Rendered when no session is active. Defaults to nothing. */
	fallback?: ReactNode;
}

/** Reload through the sign-in gate at this address without deleting the session. */
export const navigateToSignIn = (): void => {
	window.location.reload();
};

export interface AuthProvider {
	/** Access renewal leaves once through the login session. */
	renewOnce?: () => boolean;
	/**
	 * Ends the session on the server and leaves the page. A promise confirms it,
	 * or rejects, and then the next start of the app tries again. A sign-out that
	 * is a navigation returns nothing, and is asked for once.
	 */
	signOut?: () => void | Promise<void>;
	signInUrl?: string;
	/** Called once at boot, before render, to initialize the identity SDK. */
	configure(): void;
	/**
	 * The current session's bearer token. The session facade reads it here, so the identity SDK stays inside the provider.
	 *
	 * `null` means there is no token to present — the session is a cookie that the
	 * browser sends itself, or no identity system is composed or configured — and
	 * the request travels without an Authorization header. It never means the token
	 * could not be produced: a provider that needs one and fails to mint it throws,
	 * because a request that cannot be authenticated must not be sent.
	 */
	getToken(): Promise<string | null>;
	/** Identity context that must also exist during remembered offline reading. */
	Provider?: FC<{ children: ReactNode }>;
	/** Online-only gate that renders children once a session is established. */
	SessionGate?: FC<{ children: ReactNode }>;
	/**
	 * Render-prop over the active session's identity and sign-out action.
	 * Renders `fallback` when no session is active.
	 */
	Account: FC<AuthAccountProps>;
}

/**
 * The zero-identity provider. It has no session and no identity SDK, so a
 * surface that renders without a mounted provider (an isolated component
 * render, a harness) degrades to "signed out" instead of crashing.
 */
export const noneAuthProvider: AuthProvider = {
	configure: () => {},
	getToken: async () => null,
	Account: ({ fallback = null }) => <>{fallback}</>,
};

const AuthProviderContext = createContext<AuthProvider>(noneAuthProvider);

export const AuthProviderProvider = ({
	value,
	children,
}: {
	value: AuthProvider;
	children?: ReactNode;
}) => {
	const provider = useMemo<AuthProvider>(
		() => ({
			...value,
			Account: ({ children, ...props }) => (
				<value.Account {...props}>
					{(account) =>
						children({
							...account,
							signOut: () => signOut(value.signOut ?? account.signOut),
						})
					}
				</value.Account>
			),
		}),
		[value],
	);
	return <AuthProviderContext value={provider}>{children}</AuthProviderContext>;
};

export const useAuthProvider = (): AuthProvider =>
	useContext(AuthProviderContext);
