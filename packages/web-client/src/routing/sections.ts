import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { configOptions } from "../lib/config-options";
import { signedInServicesOf } from "../lib/sign-in";

/**
 * A top-level destination, as the sidebar and the keyboard name it. These are
 * the moves that leave whatever the reader is on rather than open something
 * under it, so they carry no panels and no query.
 */
export type AppSection =
	| "inbox"
	| "flagged"
	| "outbox"
	| "settings"
	| "accounts"
	| "calendars"
	| "importConfig";

const sectionRoute = {
	inbox: "/mail/inbox",
	flagged: "/mail/flagged",
	outbox: "/mail/outbox",
	settings: "/settings",
	accounts: "/settings/accounts",
	calendars: "/settings/calendars",
	importConfig: "/import",
} as const satisfies Record<AppSection, string>;

/** Go to a top-level section by name, so no caller writes a path. */
export function useGoToSection(): (section: AppSection) => void {
	const navigate = useNavigate();
	return useCallback(
		(section: AppSection) => {
			navigate({ to: sectionRoute[section] });
		},
		[navigate],
	);
}

/**
 * Open one account's settings on its outgoing-mail fields.
 *
 * The account and the field to land on ride the address, so the banner that
 * sends the reader there is not also responsible for telling the settings pane
 * what it was about.
 */
export function useConfigureAccountSmtp(): (accountId: string) => void {
	const navigate = useNavigate();
	return useCallback(
		(accountId: string) => {
			navigate({
				to: "/settings/accounts",
				search: { editAccountId: accountId, focusSmtp: true },
			});
		},
		[navigate],
	);
}

/**
 * Open a settings section by id. A built-in section matches its own literal
 * route before `/settings/$slotId`, so one call reaches both kinds.
 */
export function useOpenSettingsSection(): (slotId: string) => void {
	const navigate = useNavigate();
	return useCallback(
		(slotId: string) => {
			navigate({ to: "/settings/$slotId", params: { slotId } });
		},
		[navigate],
	);
}

/**
 * Open what a sign-in with a provider brought: the calendar when the account has
 * one, and else its mail. That is the confirmation, so no page says it worked.
 * The accounts are read first, because both screens send a person without any to
 * the onboarding.
 */
export function useOpenSignedIn(): (accountId: string) => Promise<void> {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	return useCallback(
		async (accountId: string) => {
			const { queryKey } = configOptions();
			await queryClient.refetchQueries({ queryKey });
			const account = queryClient
				.getQueryData(queryKey)
				?.accounts.find((candidate) => candidate.accountId === accountId);
			await navigate({
				to:
					account && signedInServicesOf(account).includes("Calendar")
						? "/calendar"
						: "/mail/inbox",
				replace: true,
			});
		},
		[navigate, queryClient],
	);
}
