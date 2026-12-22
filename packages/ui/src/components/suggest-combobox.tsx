import { type ReactNode, type RefObject, useContext, useState } from "react";
import { PopupContainer } from "../lib/popup-container.js";
import {
	Combobox,
	ComboboxContent,
	ComboboxItem,
	ComboboxList,
} from "./ui/combobox.js";

export interface Suggestion {
	/** The value the field takes when this option is picked. */
	value: string;
	/** What the row reads. Defaults to the value. */
	label?: string;
	/** Secondary text on the row — the address behind a display name, say. */
	hint?: string;
	/** Where the suggestion came from, when that is worth saying ("selected"). */
	source?: string;
}

export interface SuggestComboboxProps {
	/** What the field holds. */
	value: string;
	onValueChange: (value: string) => void;
	suggestions: readonly Suggestion[];
	onPick: (suggestion: Suggestion) => void;
	/** Names the list for screen readers. */
	label: string;
	/** What the list hangs under, where that is wider than the input. */
	anchor?: RefObject<Element | null>;
	/** Offer the next list after a pick, for a field that takes several terms. */
	reopens?: boolean;
	/** The open list's highlighted option, for a field with accept keys of its own. */
	onHighlight?: (suggestion: Suggestion | undefined) => void;
	/** The field, built on one of the combobox inputs. */
	children: ReactNode;
}

/**
 * Fabric's combobox over a free-text field. The host looks the suggestions up,
 * and they are a shortcut, never a constraint: only typing and a pick change what
 * the field holds.
 */
export function SuggestCombobox({
	value,
	onValueChange,
	suggestions,
	onPick,
	label,
	anchor,
	reopens = false,
	onHighlight,
	children,
}: SuggestComboboxProps) {
	const [offered, setOffered] = useState(false);
	const container = useContext(PopupContainer);
	return (
		<Combobox
			items={suggestions}
			filter={null}
			value={null}
			onValueChange={(picked: Suggestion | null) => {
				if (picked) onPick(picked);
			}}
			inputValue={value}
			onInputValueChange={(next, { reason }) => {
				if (reason === "input-change") onValueChange(next);
			}}
			open={offered && suggestions.length > 0}
			onOpenChange={(next, { reason }) =>
				setOffered(next || (reopens && reason === "item-press"))
			}
			onItemHighlighted={onHighlight}
		>
			{children}
			<ComboboxContent anchor={anchor} container={container}>
				<ComboboxList aria-label={label}>
					{(suggestion: Suggestion) => (
						<ComboboxItem key={suggestion.value} value={suggestion}>
							<span className="min-w-0 flex-1 truncate">
								{suggestion.label ?? suggestion.value}
							</span>
							{suggestion.hint && (
								<span className="min-w-0 truncate text-xs text-muted-foreground">
									{suggestion.hint}
								</span>
							)}
							{suggestion.source && (
								<span className="shrink-0 text-xs text-muted-foreground">
									{suggestion.source}
								</span>
							)}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}
