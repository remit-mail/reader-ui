import {
	configOperationsGetConfigOptions,
	oAuthOperationsOauthStartMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	OAuthStartRequest,
	RemitImapAccountResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
	redirectStallMessage,
	useRedirectEnded,
} from "../../hooks/useRedirectEnded";
import type { SignInProvider } from "../../lib/sign-in";

export interface ProviderSignIn {
	/** Why it didn't start, or why its end can't be seen. */
	error: string | null;
	/** The window is about to leave. */
	redirecting: boolean;
	/** The window left, and nothing here knows how that ended. */
	awaitingReturn: boolean;
	start: (request: OAuthStartRequest) => void;
}

/**
 * Sends this window to a provider's page, and sees it when the sign-in ended in
 * another window.
 *
 * The provider's answer comes back to whichever window the platform picks, and
 * on iOS that is often the browser rather than the app launched from the home
 * screen. So this window decides on the account list rather than on having been
 * the one that got the redirect: `isDone` finds the account that finished.
 *
 * Every return leg is a chance to find that account, not a verdict on the
 * sign-in — a person who comes back halfway to read a password has not failed
 * anything, so the check stays armed until it finds one or the step is left.
 */
export const useProviderSignIn = ({
	provider,
	initialError,
	isDone,
	onConnected,
}: {
	provider: SignInProvider;
	initialError?: string;
	/** `before` is the account as it was when the window left, when it was here. */
	isDone: (
		account: RemitImapAccountResponse,
		before: RemitImapAccountResponse | undefined,
	) => boolean;
	onConnected: (accountId: string) => void;
}): ProviderSignIn => {
	const [error, setError] = useState<string | null>(initialError ?? null);
	const [awaitingReturn, setAwaitingReturn] = useState(false);
	const [preparing, setPreparing] = useState(false);
	// The account read is in flight across a step the person can leave — Escape
	// and Back both unmount it — and it ends in a redirect that would take the
	// whole window with it.
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	// The accounts this instance held when the redirect started. It has to be a
	// real list: against an empty stand-in every account already here reads as
	// the one just connected.
	const accountsBefore = useRef<RemitImapAccountResponse[]>([]);

	const { refetch: refetchConfig } = useQuery(
		configOperationsGetConfigOptions(),
	);

	const markRedirectStarted = useRedirectEnded((end) => {
		setPreparing(false);
		// A redirect that never took the window says nothing about the account, so
		// there is nothing to read the config for — only a failure to state.
		if (end === "stalled") {
			setAwaitingReturn(false);
			setError(redirectStallMessage(provider.name));
			return;
		}
		void refetchConfig().then(({ data, isError }) => {
			if (!mounted.current) return;
			if (isError || !data) {
				setError(
					"Couldn't check whether the sign-in finished. Open Settings › Accounts to see whether the account is connected.",
				);
				return;
			}
			setError(null);
			const connected = data.accounts.find((account) =>
				isDone(
					account,
					accountsBefore.current.find(
						({ accountId }) => accountId === account.accountId,
					),
				),
			);
			if (connected) onConnected(connected.accountId);
		});
	});

	const startMutation = useMutation({
		...oAuthOperationsOauthStartMutation(),
		onSuccess: (data) => {
			// A step the person left while this was in flight does not get to take the
			// window with it. `assign` is not synchronous either — the page is still
			// here while the browser fetches the provider's — so the control stays busy
			// until this window has been away and come back.
			if (!mounted.current) return;
			markRedirectStarted();
			setAwaitingReturn(true);
			window.location.assign(data.authorizationUrl);
		},
		onError: (err) => {
			setPreparing(false);
			setError(err instanceof Error ? err.message : "Failed to start sign-in");
		},
	});

	const redirecting = preparing || startMutation.isPending;

	// The account list is read first and the redirect goes from what it says, so
	// the window that comes back has something to recognise a new account
	// against. A list that cannot be read stops the flow here, where it can be
	// retried, rather than at the return leg where nothing can be concluded.
	const start = (request: OAuthStartRequest) => {
		if (redirecting) return;
		setError(null);
		setPreparing(true);
		void refetchConfig().then(({ data, isError }) => {
			if (!mounted.current) return;
			if (isError || !data) {
				setPreparing(false);
				setError(
					"Couldn't read this instance's accounts, so sign-in can't be tracked. Check your connection and try again.",
				);
				return;
			}
			accountsBefore.current = data.accounts;
			startMutation.mutate({ path: { provider: provider.key }, body: request });
		});
	};

	return { error, redirecting, awaitingReturn, start };
};
