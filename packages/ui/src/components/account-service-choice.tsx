import { useId } from "react";
import { FailureAlert } from "./failure-alert.js";
import { Checkbox } from "./ui/checkbox.js";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from "./ui/field.js";

/** One service an account can use. Mirrors the set the account endpoints take. */
export type AccountService = "Mail" | "Calendar";

/** Refusal for the empty set: every account uses something. */
export const ACCOUNT_SERVICE_EMPTY_MESSAGE = "Tick Mail, Calendar or both.";

/** One service as every surface names it: the same label and the same line. */
export interface AccountServiceRow {
	id: AccountService;
	label: string;
	description: string;
}

export const ACCOUNT_SERVICE_ROWS: AccountServiceRow[] = [
	{
		id: "Mail",
		label: "Mail",
		description: "Read and send your mail here.",
	},
	{
		id: "Calendar",
		label: "Calendar",
		description: "See and change your events here.",
	},
];

/**
 * How every surface names a service an account has switched off. One wording,
 * so an account list, a picker and the sidebar say the same thing about the
 * same account.
 */
export const ACCOUNT_SERVICE_OFF_LABEL: Record<AccountService, string> = {
	Mail: "mail sync off",
	Calendar: "calendar sync off",
};

export interface AccountServiceChoiceProps {
	/** Services this provider has. Under two of them the rows are absent. */
	offered: AccountService[];
	selected: AccountService[];
	onChange: (next: AccountService[]) => void;
	/** What a service does at this provider, where the usual line isn't true. */
	notes?: Partial<Record<AccountService, string>>;
	/** Refusal shown under the rows, e.g. ACCOUNT_SERVICE_EMPTY_MESSAGE. */
	error?: string;
}

export function AccountServiceChoice({
	offered,
	selected,
	onChange,
	notes,
	error,
}: AccountServiceChoiceProps) {
	const groupId = useId();
	const rows = ACCOUNT_SERVICE_ROWS.filter((row) => offered.includes(row.id));

	const refusal = error ? (
		<FailureAlert className="mt-2" title={error} />
	) : null;

	// A single-service provider has nothing to choose, but its host can still
	// refuse an empty set, and that refusal has to land somewhere.
	if (rows.length < 2) return refusal;

	const toggle = (id: AccountService, checked: boolean) => {
		if (!checked) {
			onChange(selected.filter((service) => service !== id));
			return;
		}
		onChange(
			rows
				.filter((row) => row.id === id || selected.includes(row.id))
				.map((row) => row.id),
		);
	};

	return (
		<fieldset>
			<legend className="sr-only">What do you want to use in Remit?</legend>
			<div className="divide-y divide-border">
				{rows.map((row) => (
					<Field key={row.id} orientation="horizontal" className="py-2.5">
						<Checkbox
							id={`${groupId}-${row.id}`}
							aria-describedby={`${groupId}-${row.id}-note`}
							checked={selected.includes(row.id)}
							onCheckedChange={(checked) => toggle(row.id, checked)}
						/>
						<FieldContent>
							<FieldLabel htmlFor={`${groupId}-${row.id}`}>
								{row.label}
							</FieldLabel>
							<FieldDescription id={`${groupId}-${row.id}-note`}>
								{notes?.[row.id] ?? row.description}
							</FieldDescription>
						</FieldContent>
					</Field>
				))}
			</div>
			{refusal}
		</fieldset>
	);
}
