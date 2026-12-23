import { useId } from "react";
import { FailureAlert } from "./failure-alert.js";
import { Checkbox } from "./ui/checkbox.js";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from "./ui/field.js";

/** One service an account syncs. Mirrors the set the account endpoints take. */
export type AccountService = "Mail" | "Calendar";

/** Refusal for the empty set: no stored account ever syncs nothing. */
export const ACCOUNT_SERVICE_EMPTY_MESSAGE =
	"Pick at least one. An account has to sync something.";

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
		description: "Messages, folders and sending.",
	},
	{
		id: "Calendar",
		label: "Calendar",
		description: "This account's provider calendar, read into Remit.",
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
	/** Provider named in the re-consent line, e.g. "Microsoft". */
	providerName: string;
	/** Services this provider syncs. Under two of them the rows are absent. */
	offered: AccountService[];
	selected: AccountService[];
	onChange: (next: AccountService[]) => void;
	/** Refusal shown under the rows, e.g. ACCOUNT_SERVICE_EMPTY_MESSAGE. */
	error?: string;
}

export function AccountServiceChoice({
	providerName,
	offered,
	selected,
	onChange,
	error,
}: AccountServiceChoiceProps) {
	const noteId = useId();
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
		<fieldset aria-describedby={noteId}>
			<legend className="text-dense font-semibold text-foreground">
				What should Remit sync?
			</legend>
			<div className="mt-1 divide-y divide-border">
				{rows.map((row) => (
					<Field key={row.id} orientation="horizontal" className="py-2.5">
						<Checkbox
							id={`${noteId}-${row.id}`}
							aria-describedby={`${noteId}-${row.id}-note`}
							checked={selected.includes(row.id)}
							onCheckedChange={(checked) => toggle(row.id, checked)}
						/>
						<FieldContent>
							<FieldLabel htmlFor={`${noteId}-${row.id}`}>
								{row.label}
							</FieldLabel>
							<FieldDescription id={`${noteId}-${row.id}-note`}>
								{row.description}
							</FieldDescription>
						</FieldContent>
					</Field>
				))}
			</div>
			<p id={noteId} className="mt-1.5 text-xs text-faint">
				{`Adding a service later means signing in with ${providerName} again.`}
			</p>
			{refusal}
		</fieldset>
	);
}
