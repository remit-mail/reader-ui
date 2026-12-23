import { useRef } from "react";
import { Plus, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	type ClauseField,
	clauseFieldHint,
	clauseFieldLabel,
	clauseFieldOrder,
	type RuleClause,
} from "./filter-rule.js";
import { SuggestCombobox, type Suggestion } from "./suggest-combobox.js";
import { Button } from "./ui/button.js";
import { ComboboxInput } from "./ui/combobox.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";

const chipShell =
	"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs";

export interface ClauseChipProps {
	clause: RuleClause;
	onEdit?: () => void;
	onRemove?: () => void;
}

export function ClauseChip({ clause, onEdit, onRemove }: ClauseChipProps) {
	return (
		<span
			className={cn(
				chipShell,
				clause.derived
					? "border-dashed border-input bg-muted"
					: "border-border bg-card",
			)}
		>
			<button
				type="button"
				onClick={onEdit}
				aria-label={`Edit ${clauseFieldLabel(clause.field)} clause`}
				className="flex items-center gap-1 text-left"
			>
				<span className="font-medium text-muted-foreground">
					{clauseFieldLabel(clause.field)}
				</span>
				<span className="text-foreground">{clause.value}</span>
			</button>
			{clause.derived && (
				<span className="text-xs text-faint">from sender</span>
			)}
			{onRemove && (
				<button
					type="button"
					onClick={onRemove}
					aria-label={`Remove ${clauseFieldLabel(clause.field)} clause`}
					className="flex size-4 items-center justify-center rounded-full text-faint hover:bg-muted hover:text-muted-foreground"
				>
					<X className="size-3" />
				</button>
			)}
		</span>
	);
}

export interface AddChipButtonProps {
	label: string;
	onClick?: () => void;
}

export function AddChipButton({ label, onClick }: AddChipButtonProps) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				chipShell,
				"border-dashed border-input text-muted-foreground hover:border-link hover:text-link",
			)}
		>
			<Plus className="size-3" aria-hidden="true" />
			{label}
		</button>
	);
}

export interface ClauseDraft {
	field: ClauseField;
	value: string;
}

export interface ClauseEditorProps {
	draft: ClauseDraft;
	/** `add` seeds a new clause; `edit` amends an existing one. */
	mode: "add" | "edit";
	/**
	 * The fields offered in the picker, in menu order. Defaults to the whole
	 * vocabulary; a consumer narrows it to the fields its deployment can actually
	 * match, so the editor never offers a clause the backend cannot evaluate.
	 */
	fields?: ClauseField[];
	/**
	 * Values worth offering for the field being edited — known senders for a
	 * `From` clause, their domains for a `FromDomain` one. A shortcut and never a
	 * constraint: whatever is typed stands, matches or not, and a field with
	 * nothing to offer is a plain text box.
	 */
	suggestions?: readonly Suggestion[];
	onChangeField?: (field: ClauseField) => void;
	onChangeValue?: (value: string) => void;
	onSubmit?: () => void;
	onCancel?: () => void;
}

/**
 * Inline form for adding or editing one clause — field picker plus a value
 * input, from the design-system primitives so it never drifts from the rest of
 * the editor. The chip it produces renders through {@link ClauseChip}.
 */
export function ClauseEditor({
	draft,
	mode,
	fields = clauseFieldOrder,
	suggestions = [],
	onChangeField,
	onChangeValue,
	onSubmit,
	onCancel,
}: ClauseEditorProps) {
	const hint = clauseFieldHint(draft.field);
	/** The arrow keys asked for a suggestion since the last letter or Enter. */
	const reached = useRef(false);
	const fieldOptions = fields.map((field) => ({
		value: field,
		label: clauseFieldLabel(field),
	}));
	return (
		<div className="space-y-1.5 rounded-lg border border-link bg-card p-2">
			<div className="flex flex-wrap items-center gap-2">
				<Select
					items={fieldOptions}
					value={draft.field}
					onValueChange={(field) => field && onChangeField?.(field)}
				>
					<SelectTrigger aria-label="Clause field" className="w-32 shrink-0">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{fieldOptions.map(({ value, label }) => (
							<SelectItem key={value} value={value}>
								{label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<SuggestCombobox
					value={draft.value}
					onValueChange={(value) => {
						reached.current = false;
						onChangeValue?.(value);
					}}
					suggestions={suggestions}
					onPick={(suggestion) => onChangeValue?.(suggestion.value)}
					label={`${clauseFieldLabel(draft.field)} suggestions`}
				>
					<ComboboxInput
						aria-label="Clause value"
						placeholder="value…"
						autoComplete="off"
						showTrigger={false}
						onKeyDown={(e) => {
							if (e.key === "ArrowDown" || e.key === "ArrowUp")
								reached.current = true;
							if (e.key !== "Enter") return;
							// The list takes Enter for the suggestion it highlights.
							if (e.currentTarget.hasAttribute("aria-activedescendant")) return;
							// The suggestion asked for has not loaded. Any text may be a
							// value, so the next Enter takes it as typed.
							if (reached.current) {
								reached.current = false;
								e.preventBaseUIHandler();
								return;
							}
							onSubmit?.();
						}}
						className="min-w-40 flex-1"
					/>
				</SuggestCombobox>
				<Button
					size="sm"
					onClick={onSubmit}
					disabled={draft.value.trim() === ""}
					className="shrink-0"
				>
					{mode === "add" ? "Add" : "Save"}
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={onCancel}
					aria-label="Cancel clause edit"
				>
					<X />
				</Button>
			</div>
			{hint && <p className="px-0.5 text-xs text-faint">{hint}</p>}
		</div>
	);
}
