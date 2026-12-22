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
 * What a caller acting on the field's contents holds it by.
 *
 * The field commits on blur behind a timer, so that a click travelling towards a
 * suggestion is not answered by the list disappearing under it. Anything that
 * acts on the recipients — sending — is a press that blurs the field, and so
 * lands inside that window and reads the list as it stood before the last
 * address was typed. `commitPending` closes it: it takes what is in the field
 * and hands back the list including it, in the same tick as the press.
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
	/** The current text, reported so the caller can look candidates up. */
	onQueryChange?: (query: string) => void;
	/**
	 * What the field is holding but has not committed, so a caller whose own
	 * state turns on having a recipient counts what is on screen.
	 */
	onPendingChange?: (pending: ParsedAddressInput) => void;
	ref?: Ref<ComposeAddressFieldHandle>;
}

/** How long a click has to reach a suggestion before the blur commits the field. */
const BLUR_COMMIT_MS = 150;

export const ComposeAddressField = ({
	label,
	addresses,
	onChange,
	placeholder,
	suggestions = [],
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

	const blurCommitRef = useRef<ReturnType<typeof setTimeout> | undefined>(
		undefined,
	);
	const cancelBlurCommit = useCallback(() => {
		if (blurCommitRef.current === undefined) return;
		clearTimeout(blurCommitRef.current);
		blurCommitRef.current = undefined;
	}, []);
	useEffect(() => cancelBlurCommit, [cancelBlurCommit]);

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
			cancelBlurCommit();
			if (existingEmails.has(entry.email.toLowerCase())) return;
			onChange([...addresses, entry]);
			setInput("");
		},
		[addresses, existingEmails, onChange, setInput, cancelBlurCommit],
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
		cancelBlurCommit();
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
	}, [
		pending,
		addresses,
		existingEmails,
		onChange,
		setInput,
		cancelBlurCommit,
	]);

	const clearPending = useCallback(() => {
		cancelBlurCommit();
		setInput("");
	}, [setInput, cancelBlurCommit]);

	useImperativeHandle(ref, () => ({ commitPending, clearPending }), [
		commitPending,
		clearPending,
	]);

	// A blur that has already been answered — by a send committing the field in
	// the same press — must not commit again off the value it saw on the way out.
	const latestCommitRef = useRef(commitPending);
	useEffect(() => {
		latestCommitRef.current = commitPending;
	}, [commitPending]);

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

	// The delay is what keeps a click on a suggestion alive: the press blurs the
	// input before it lands, and committing straight away would take the list out
	// from under the pointer.
	const handleBlur = useCallback(() => {
		cancelBlurCommit();
		blurCommitRef.current = setTimeout(() => {
			blurCommitRef.current = undefined;
			latestCommitRef.current();
		}, BLUR_COMMIT_MS);
	}, [cancelBlurCommit]);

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
				onPick={pickOption}
				label={`${label} suggestions`}
				anchor={anchor}
				onHighlight={(suggestion) => {
					highlighted.current = suggestion;
				}}
			>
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
						onKeyDown={handleKeyDown}
						onBlur={handleBlur}
						placeholder={addresses.length === 0 ? placeholder : ""}
						className="min-w-[120px]"
						autoComplete="off"
					/>
				</ComboboxChips>
			</SuggestCombobox>
		</div>
	);
};
