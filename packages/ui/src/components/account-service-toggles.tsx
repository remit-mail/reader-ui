import { type ReactNode, useId } from "react";
import {
	ACCOUNT_SERVICE_ROWS,
	type AccountService,
} from "./account-service-choice.js";
import { Switch } from "./ui/switch.js";

export type AccountServiceIntent = "on" | "off";

/** What a service that is off leaves behind. Turning it off removes nothing. */
const OFF: Record<AccountService, string> = {
	Mail: "Off. Your mail is kept, but it doesn't show, and nothing new comes in.",
	Calendar: "Off. Your events are kept, but they don't show.",
};

export interface AccountServiceTogglesProps {
	/** Where a service that isn't shared yet signs in, e.g. "Google". */
	providerName: string;
	/** Services this account can have. Under two, nothing renders. */
	offered: AccountService[];
	/** Services that are on. */
	enabled: AccountService[];
	/** Services the provider shares already. The others cost a sign-in. */
	consented: AccountService[];
	/** Holds every control still while the host has a change in flight. */
	disabled?: boolean;
	/** What a person can do with the calendar while it is on. */
	calendarActions?: ReactNode;
	/** What a person can set for the mail while it is on. */
	mailSettings?: ReactNode;
	/** Asks the host for a change. The host owns the question and the commit. */
	onRequestChange: (
		service: AccountService,
		intent: AccountServiceIntent,
	) => void;
}

/**
 * What an account is used for, on the account settings screen (#1179), mail
 * first. A service that the provider doesn't share yet is off, and says that
 * turning it on goes by a sign-in.
 *
 * An account with one service gets no switch at all rather than one it can
 * never move.
 */
export function AccountServiceToggles({
	providerName,
	offered,
	enabled,
	consented,
	disabled = false,
	calendarActions,
	mailSettings,
	onRequestChange,
}: AccountServiceTogglesProps) {
	const groupId = useId();
	const rows = ACCOUNT_SERVICE_ROWS.filter((row) => offered.includes(row.id));

	if (rows.length < 2) return null;

	return (
		<fieldset className="divide-y divide-border">
			<legend className="sr-only">What you use this account for</legend>
			{rows.map((row) => {
				const on = enabled.includes(row.id);
				const id = `${groupId}-${row.id}`;
				const off = consented.includes(row.id)
					? OFF[row.id]
					: `Off. To turn it on, you sign in with ${providerName}.`;
				return (
					<div key={row.id} className="py-3 first-of-type:pt-0 last:pb-0">
						<div className="flex items-center gap-3">
							<div className="min-w-0 flex-1 text-sm">
								<label htmlFor={id} className="block font-medium">
									{row.label}
								</label>
								<p id={`${id}-note`} className="text-muted-foreground">
									{on ? row.description : off}
								</p>
							</div>
							<Switch
								id={id}
								checked={on}
								aria-describedby={`${id}-note`}
								disabled={disabled}
								onCheckedChange={() =>
									onRequestChange(row.id, on ? "off" : "on")
								}
							/>
						</div>
						{on && row.id === "Mail" && mailSettings}
						{on && row.id === "Calendar" && calendarActions}
					</div>
				);
			})}
		</fieldset>
	);
}
