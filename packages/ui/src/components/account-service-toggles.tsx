import { type ReactNode, useId } from "react";
import { CalendarPlus, Plus } from "../icons.js";
import {
	ACCOUNT_SERVICE_ROWS,
	type AccountService,
} from "./account-service-choice.js";
import { Button } from "./ui/button.js";
import { Switch } from "./ui/switch.js";

export type AccountServiceIntent = "on" | "off";

/** What a service that is off leaves behind. Turning it off removes nothing. */
const OFF: Record<AccountService, string> = {
	Mail: "Off. Your mail stays here, and nothing new comes in.",
	Calendar: "Off. Your events are kept, but they don't show.",
};

export interface AccountServiceTogglesProps {
	/** Goes on the button that adds a service, e.g. "Google". */
	providerName: string;
	/** Services this account can have. Under two, nothing renders. */
	offered: AccountService[];
	/** Services that are on. */
	enabled: AccountService[];
	/** Services the provider shares already. The others cost a sign-in. */
	consented: AccountService[];
	/** What a service does at this provider, where the usual lines aren't true. */
	notes?: Partial<Record<AccountService, string>>;
	/** Holds every control still while the host has a change in flight. */
	disabled?: boolean;
	/** What a person can do with the calendar while it is on. */
	calendarActions?: ReactNode;
	/** Asks the host for a change. The host owns the question and the commit. */
	onRequestChange: (
		service: AccountService,
		intent: AccountServiceIntent,
	) => void;
}

/**
 * What an account is used for, on the account settings screen (#1179), mail
 * first. A service the provider shares has a switch. One that it doesn't share
 * yet has a button, because adding it leaves for the provider's page.
 *
 * An account with one service gets no switch at all rather than one it can
 * never move.
 */
export function AccountServiceToggles({
	providerName,
	offered,
	enabled,
	consented,
	notes,
	disabled = false,
	calendarActions,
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
				const shared = on || consented.includes(row.id);
				return (
					<div key={row.id} className="py-3 first-of-type:pt-0 last:pb-0">
						<div className="flex items-center gap-3">
							<div className="min-w-0 flex-1 text-sm">
								{/* The label is the switch's; without a switch it is text. */}
								{shared ? (
									<label htmlFor={id} className="block font-medium">
										{row.label}
									</label>
								) : (
									<p className="font-medium">{row.label}</p>
								)}
								<p id={`${id}-note`} className="text-muted-foreground">
									{notes?.[row.id] ??
										(on || !shared ? row.description : OFF[row.id])}
								</p>
							</div>
							{shared && (
								<Switch
									id={id}
									checked={on}
									aria-describedby={`${id}-note`}
									disabled={disabled}
									onCheckedChange={() =>
										onRequestChange(row.id, on ? "off" : "on")
									}
								/>
							)}
						</div>
						{!shared && (
							<Button
								variant="secondary"
								className="mt-2 h-11 desktop:h-8"
								disabled={disabled}
								onClick={() => onRequestChange(row.id, "on")}
							>
								{row.id === "Calendar" ? <CalendarPlus /> : <Plus />}
								{`Add ${providerName} ${row.label}`}
							</Button>
						)}
						{on && row.id === "Calendar" && calendarActions}
					</div>
				);
			})}
		</fieldset>
	);
}
