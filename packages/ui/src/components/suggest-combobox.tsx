import {
	type ComponentProps,
	type ReactNode,
	type RefObject,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	Combobox,
	ComboboxContent,
	type ComboboxInput,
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

type InputKeyHandler = NonNullable<
	ComponentProps<typeof ComboboxInput>["onKeyDown"]
>;

export interface SuggestComboboxProps {
	/** What the field holds. */
	value: string;
	onValueChange: (value: string) => void;
	suggestions: readonly Suggestion[];
	/** A lookup for what the field holds is still on its way. */
	pending?: boolean;
	onPick: (suggestion: Suggestion) => void;
	/** Names the list for screen readers. */
	label: string;
	/** What the list hangs under, where that is wider than the input. */
	anchor?: RefObject<Element | null>;
	/** Offer the next list after a pick, for a field that takes several terms. */
	reopens?: boolean;
	/** The open list's highlighted option, for a field with accept keys of its own. */
	onHighlight?: (suggestion: Suggestion | undefined) => void;
	/** Enter took the text as typed. The list takes it for a highlighted option. */
	onEnter?: InputKeyHandler;
	/**
	 * After an arrow key the text waits as long as a list is coming or open, also
	 * when it already reads as a whole value. Without this, a second Enter takes it.
	 */
	waitsForList?: boolean;
	/** Tab takes the text as Enter does, so it waits as Enter does. */
	tabAccepts?: boolean;
	/**
	 * The field, built on one of the combobox inputs. One that uses `onEnter`
	 * passes the key handler on to its input.
	 */
	children: ReactNode | ((onKeyDown: InputKeyHandler) => ReactNode);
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
	pending = false,
	onPick,
	label,
	anchor,
	reopens = false,
	onHighlight,
	onEnter,
	waitsForList = false,
	tabAccepts = false,
	children,
}: SuggestComboboxProps) {
	const [offered, setOffered] = useState(false);
	// A highlight left on the list that follows a pick would have the next Enter
	// take a row nobody chose. An empty list, never painted, drops it.
	const [justPicked, setJustPicked] = useState(false);
	useLayoutEffect(() => {
		if (justPicked) setJustPicked(false);
	}, [justPicked]);
	const open = offered && suggestions.length > 0;
	const highlighted = useRef(false);
	/** The arrow keys asked for a suggestion since the last letter, pick or Enter. */
	const reached = useRef(false);
	const onKeyDown: InputKeyHandler = (event) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp")
			reached.current = true;
		const accepts =
			event.key === "Enter" || (tabAccepts && event.key === "Tab");
		// A list on its way out still has its highlight, and no longer takes Enter.
		if (!accepts || (open && highlighted.current)) return;
		const waits = reached.current && (pending || open);
		reached.current = waits && waitsForList;
		if (!waits) {
			onEnter?.(event);
			return;
		}
		// The suggestion asked for is not there yet, so the text waits for it.
		event.preventDefault();
		event.preventBaseUIHandler();
	};
	return (
		<Combobox
			items={justPicked ? [] : suggestions}
			filter={null}
			value={null}
			onValueChange={(picked: Suggestion | null) => {
				if (!picked) return;
				reached.current = false;
				setJustPicked(true);
				onPick(picked);
			}}
			inputValue={value}
			onInputValueChange={(next, { reason }) => {
				if (reason !== "input-change") return;
				reached.current = false;
				onValueChange(next);
			}}
			open={open}
			onOpenChange={(next, { reason }) =>
				setOffered(next || (reopens && reason === "item-press"))
			}
			onItemHighlighted={(suggestion, { reason }) => {
				highlighted.current = Boolean(suggestion);
				// The arrows went past the end of the list, back to the text.
				if (!suggestion && reason === "keyboard") reached.current = false;
				onHighlight?.(suggestion ?? undefined);
			}}
		>
			{typeof children === "function" ? children(onKeyDown) : children}
			<ComboboxContent anchor={anchor}>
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
