import type { Ref } from "react";
import {
	useCallback,
	useEffect,
	useImperativeHandle,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	type AddressEntry,
	type ParsedAddressInput,
	parseAddressInput,
} from "../lib/parse-address-input.js";
import { AddressTag } from "./address-tag.js";
import { SuggestCombobox, type Suggestion } from "./suggest-combobox.js";
import {
	ComboboxChips,
	ComboboxChipsInput,
	useComboboxAnchor,
} from "./ui/combobox.js";
import { Label } from "./ui/label.js";

export type { AddressEntry, ParsedAddressInput };

/** What the field holds, after a commit. */
export interface ComposeAddressCommit {
	/** Every address the field now has, the ones just taken included. */
	addresses: AddressEntry[];
	/** What was left in the field because it is not an address. */
	unparsed: string;
}

/**
 * What a caller acting on the field's contents holds it by. Sending can start
 * from a shortcut while the field still has the focus, so it takes what is typed
 * through `commitPending` and gets the list including it.
 */
export interface ComposeAddressFieldHandle {
	/**
	 * Take the addresses the field is holding and report what it holds after.
	 * Anything that is not an address stays in the field and is named in
	 * `unparsed`, for the caller to refuse on rather than send without.
	 */
	commitPending: () => ComposeAddressCommit;
	/** Drop what is typed and not committed — the field's share of a new document. */
	clearPending: () => void;
}

export interface ComposeAddressFieldProps {
	label: string;
	addresses: AddressEntry[];
	onChange: (addresses: AddressEntry[]) => void;
	placeholder?: string;
	/** Candidates for what is typed so far. The caller looks them up. */
	suggestions?: readonly AddressEntry[];
	/** The candidates for what is typed are still on their way. */
	suggestionsPending?: boolean;
	/** The current text, reported so the caller can look candidates up. */
	onQueryChange?: (query: string) => void;
	/**
	 * What the field is holding but has not committed, so a caller whose own
	 * state turns on having a recipient counts what is on screen.
	 */
	onPendingChange?: (pending: ParsedAddressInput) => void;
	ref?: Ref<ComposeAddressFieldHandle>;
}

export const ComposeAddressField = ({
	label,
	addresses,
	onChange,
	placeholder,
	suggestions = [],
	suggestionsPending,
	onQueryChange,
	onPendingChange,
	ref,
}: ComposeAddressFieldProps) => {
	const [inputValue, setInputValue] = useState("");
	const inputRef = useRef<HTMLInputElement>(null);
	const anchor = useComboboxAnchor();
	const highlighted = useRef<Suggestion | undefined>(undefined);

	const pending = useMemo(() => parseAddressInput(inputValue), [inputValue]);
	useEffect(() => {
		onPendingChange?.(pending);
	}, [pending, onPendingChange]);

	const existingEmails = new Set(addresses.map((a) => a.email.toLowerCase()));
	const filteredSuggestions =
		inputValue.length >= 2
			? suggestions.filter((s) => !existingEmails.has(s.email.toLowerCase()))
			: [];

	const setInput = useCallback(
		(next: string) => {
			setInputValue(next);
			onQueryChange?.(next);
		},
		[onQueryChange],
	);

	const addAddress = useCallback(
		(entry: AddressEntry) => {
			if (existingEmails.has(entry.email.toLowerCase())) return;
			onChange([...addresses, entry]);
			setInput("");
		},
		[addresses, existingEmails, onChange, setInput],
	);

	const removeAddress = useCallback(
		(index: number) => {
			onChange(addresses.filter((_, i) => i !== index));
		},
		[addresses, onChange],
	);

	const selectSuggestion = useCallback(
		(suggestion: AddressEntry) => {
			addAddress(suggestion);
			inputRef.current?.focus();
		},
		[addAddress],
	);

	const commitPending = useCallback((): ComposeAddressCommit => {
		if (pending.entries.length === 0) {
			return { addresses, unparsed: pending.unparsed };
		}

		const taken = new Set(existingEmails);
		const next = [...addresses];
		for (const entry of pending.entries) {
			const key = entry.email.toLowerCase();
			if (taken.has(key)) continue;
			taken.add(key);
			next.push(entry);
		}

		onChange(next);
		setInput(pending.unparsed);
		return { addresses: next, unparsed: pending.unparsed };
	}, [pending, addresses, existingEmails, onChange, setInput]);

	const clearPending = useCallback(() => {
		setInput("");
	}, [setInput]);

	useImperativeHandle(ref, () => ({ commitPending, clearPending }), [
		commitPending,
		clearPending,
	]);

	const options = useMemo<Suggestion[]>(
		() =>
			filteredSuggestions.map((suggestion) => ({
				value: suggestion.email,
				label: suggestion.displayName ?? suggestion.email,
				...(suggestion.displayName ? { hint: suggestion.email } : {}),
			})),
		[filteredSuggestions],
	);

	const pickOption = (option: Suggestion) => {
		const picked = filteredSuggestions.find(
			(suggestion) => suggestion.email === option.value,
		);
		if (picked) selectSuggestion(picked);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Backspace" && inputValue === "" && addresses.length > 0) {
			removeAddress(addresses.length - 1);
			return;
		}

		if (e.key !== "Enter" && e.key !== "Tab" && e.key !== ",") return;
		if (highlighted.current) {
			// The combobox takes Enter itself.
			if (e.key === "Enter") return;
			e.preventDefault();
			pickOption(highlighted.current);
			return;
		}
		if (inputValue.trim()) {
			e.preventDefault();
			commitPending();
		}
	};

	return (
		<div className="flex items-start gap-2" data-address-field={label}>
			<Label
				htmlFor={`address-field-${label}`}
				className="h-8 w-12 shrink-0 text-muted-foreground"
			>
				{label}:
			</Label>
			<SuggestCombobox
				value={inputValue}
				onValueChange={setInput}
				suggestions={options}
				pending={suggestionsPending}
				waitsForList
				tabAccepts
				onPick={pickOption}
				label={`${label} suggestions`}
				anchor={anchor}
				onHighlight={(suggestion) => {
					highlighted.current = suggestion;
				}}
			>
				{(waitForList) => (
					<ComboboxChips ref={anchor} className="min-w-0 flex-1">
						{addresses.map((addr, i) => (
							<AddressTag
								key={addr.email}
								email={addr.email}
								displayName={addr.displayName}
								onRemove={() => removeAddress(i)}
							/>
						))}
						<ComboboxChipsInput
							ref={inputRef}
							id={`address-field-${label}`}
							onKeyDown={(event) => {
								waitForList(event);
								if (!event.defaultPrevented) handleKeyDown(event);
							}}
							onBlur={commitPending}
							placeholder={addresses.length === 0 ? placeholder : ""}
							className="min-w-[120px]"
							autoComplete="off"
						/>
					</ComboboxChips>
				)}
			</SuggestCombobox>
		</div>
	);
};
