import {
	type ReactNode,
	type Ref,
	type RefObject,
	useLayoutEffect,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn.js";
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
	/**
	 * Lays the list out as one row of buttons in this element, a
	 * {@link SuggestRow}, instead of over the page. Null until it is mounted.
	 */
	row?: Element | null;
	/** What the row says to type while there is nothing to pick. */
	prompt?: string;
	/** Offer the next list after a pick, for a field that takes several terms. */
	reopens?: boolean;
	/** The open list's highlighted option, for a field with accept keys of its own. */
	onHighlight?: (suggestion: Suggestion | undefined) => void;
	/** The field, built on one of the combobox inputs. */
	children: ReactNode;
}

/**
 * The place a phone keeps for its suggestions. It holds its height whatever is
 * in it, so what is under it never moves while a finger is on its way there.
 */
export const SuggestRow = ({ ref }: { ref: Ref<HTMLDivElement> }) => (
	<div ref={ref} className="h-11 shrink-0 border-b border-border" />
);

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
	row,
	prompt,
	reopens = false,
	onHighlight,
	children,
}: SuggestComboboxProps) {
	const [offered, setOffered] = useState(false);
	// A highlight left on the list that follows a pick would have the next Enter
	// take a row nobody chose. An empty list, never painted, drops it.
	const [justPicked, setJustPicked] = useState(false);
	useLayoutEffect(() => {
		if (justPicked) setJustPicked(false);
	}, [justPicked]);
	const inRow = row !== undefined;
	const list = (
		<ComboboxList
			// Another offer starts at its first button, wherever the last was scrolled.
			key={inRow ? suggestions[0]?.value : undefined}
			aria-label={label}
			className={cn(
				inRow &&
					"flex h-full max-h-none items-center gap-2 overflow-x-auto px-3 py-0",
			)}
		>
			{(suggestion: Suggestion) => (
				<ComboboxItem
					key={suggestion.value}
					value={suggestion}
					className={cn(
						inRow &&
							"h-9 w-auto max-w-72 shrink-0 rounded-full border border-border bg-card px-3 after:absolute after:-inset-1 active:bg-muted",
					)}
				>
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
	);
	return (
		<Combobox
			items={justPicked ? [] : suggestions}
			filter={null}
			value={null}
			onValueChange={(picked: Suggestion | null) => {
				if (!picked) return;
				setJustPicked(true);
				onPick(picked);
			}}
			inputValue={value}
			onInputValueChange={(next, { reason }) => {
				if (reason === "input-change") onValueChange(next);
			}}
			inline={inRow}
			// A finger that scrolls the row must not leave Enter a button to take.
			highlightItemOnHover={!inRow}
			open={inRow || (offered && suggestions.length > 0)}
			onOpenChange={(next, { reason }) =>
				setOffered(next || (reopens && reason === "item-press"))
			}
			onItemHighlighted={onHighlight}
		>
			{children}
			{!inRow && <ComboboxContent anchor={anchor}>{list}</ComboboxContent>}
			{row &&
				createPortal(
					suggestions.length === 0 && prompt ? (
						<p className="flex h-full items-center px-3 text-dense text-muted-foreground">
							{prompt}
						</p>
					) : (
						list
					),
					row,
				)}
		</Combobox>
	);
}
