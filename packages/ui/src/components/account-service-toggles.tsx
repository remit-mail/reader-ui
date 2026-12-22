import { useId } from "react";
import {
	ACCOUNT_SERVICE_ROWS,
	type AccountService,
} from "./account-service-choice.js";
import { Switch } from "./ui/switch.js";

/**
 * A service switch on the account settings screen. Switching off always asks,
 * because it stops a sync. Switching on asks only when the grant does not cover
 * the service yet, because granting it leaves for the provider; a service the
 * consent already covers comes back on without a question.
 */
export type AccountServiceIntent = "on" | "off";

export interface AccountServiceTogglesProps {
	/** Provider named in the consent note, e.g. "Microsoft". */
	providerName: string;
	/** Services this account's connector carries. Under two, nothing renders. */
	offered: AccountService[];
	/** Services the account syncs today. */
	enabled: AccountService[];
	/** Services the account's grant already covers. The rest cost a sign-in. */
	consented: AccountService[];
	/** Holds every switch still while the host has a change in flight. */
	disabled?: boolean;
	/** Asks the host for a change. The host owns the question and the commit. */
	onRequestChange: (
		service: AccountService,
		intent: AccountServiceIntent,
	) => void;
}

/**
 * What an account syncs, on the account settings screen (#1179). One switch per
 * service the connector carries, mail first.
 *
 * An IMAP account carries mail and nothing else, so it gets no switches at all
 * rather than one it can never move — the same rule the onboarding choice
 * follows for a single-service provider.
 */
export function AccountServiceToggles({
	providerName,
	offered,
	enabled,
	consented,
	disabled = false,
	onRequestChange,
}: AccountServiceTogglesProps) {
	const groupId = useId();
	const rows = ACCOUNT_SERVICE_ROWS.filter((row) => offered.includes(row.id));

	if (rows.length < 2) return null;

	return (
		<fieldset>
			<legend className="text-dense font-semibold text-foreground">
				What this account syncs
			</legend>
			<div className="mt-1 divide-y divide-border">
				{rows.map((row) => {
					const on = enabled.includes(row.id);
					const noteId = `${groupId}-${row.id}`;
					const needsConsent = !on && !consented.includes(row.id);
					return (
						<div
							key={row.id}
							className="flex min-h-11 items-center gap-3 py-2 text-left"
						>
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="text-dense text-foreground">{row.label}</span>
								<span id={noteId} className="text-xs text-faint">
									{needsConsent
										? `${row.description} Turning this on means signing in with ${providerName} again.`
										: row.description}
								</span>
							</span>
							<Switch
								checked={on}
								aria-label={
									needsConsent
										? `Sign in with ${providerName} to add ${row.label.toLowerCase()}`
										: `Sync ${row.label.toLowerCase()}`
								}
								aria-describedby={noteId}
								disabled={disabled}
								onCheckedChange={() =>
									onRequestChange(row.id, on ? "off" : "on")
								}
							/>
						</div>
					);
				})}
			</div>
		</fieldset>
	);
}
