import type { ReactNode } from "react";
import { X } from "../icons.js";
import {
	FilterPanelBoundary,
	FilterSheet,
	type FilterSheetProps,
	isNarrowing,
} from "./filter-sheet.js";
import { SearchBar } from "./search-bar.js";
import type { SearchChip, SearchFieldSuggest } from "./search-chip-input.js";
import type { SearchResult } from "./search-result-row.js";
import {
	type MakeFilterActionProps,
	type SearchFailure,
	type SearchResultSection,
	SearchResults,
	type SearchScope,
} from "./search-results.js";
import { Button } from "./ui/button.js";

export interface MobileSearchViewProps {
	value: string;
	onChange: (value: string) => void;
	/** Query-only clear (Esc key). The visible X uses {@link onCancel}. */
	onClear: () => void;
	/**
	 * The single dismiss control (X): clears the query AND closes the takeover so
	 * the view returns to the plain list with no stranded query/URL state.
	 */
	onCancel: () => void;
	/**
	 * The shared FilterSheet config (categories + Unread/Flagged/attachment),
	 * shown over the recent searches while the field is empty. Feed it
	 * `inboxFilterConfig()` from `filter-presets`. Omit to drop the filter chrome.
	 * Under a query only a filter that is on shows — see the component doc.
	 */
	filter?: Omit<FilterSheetProps, "children">;
	/** Recent searches shown when the query is empty. */
	recentSearches?: string[];
	onPickRecent?: (query: string) => void;
	/** Grouped result sections (e.g. "Top matches"). */
	sections?: SearchResultSection[];
	loading?: boolean;
	/** The query the results answer; see `SearchResultsProps`. */
	resultsFor?: string;
	/** The search failed; see `SearchResultsProps`. */
	failure?: SearchFailure;
	onSelectResult?: (result: SearchResult) => void;
	/** Active filter-token chips parsed from the query; see `SearchResultsProps`. */
	tokens?: { label: string; onRemove: () => void }[];
	/**
	 * Narrowing terms rendered inline inside the search field, as part of the
	 * editable expression — the same `SearchChipInput` the desktop top bar uses.
	 * Supersedes `tokens` for chips the user can act on: `tokens` renders them as
	 * a static row above the results, `chips` puts them in the field where
	 * backspace and the caret keys reach them.
	 */
	chips?: readonly SearchChip[];
	onRemoveChip?: (id: string) => void;
	/** What the search covers; see `SearchResultsProps`. Defaults to global. */
	scope?: SearchScope;
	/** "Make this a filter" affordance; see `SearchResultsProps`. */
	makeFilter?: MakeFilterActionProps;
	/** Stands under the results; see `SearchResultsProps`. */
	footer?: ReactNode;
	/** Completions for what is being typed; see `SearchChipInput`. */
	suggest?: SearchFieldSuggest;
}

/**
 * The full-screen mobile search takeover. Mirrors `MobileReadingPane` chrome: a
 * fixed top bar with the shared `SearchBar` and a single X that both clears the
 * query and dismisses the takeover (the bar's own inline clear is suppressed so
 * there is exactly one X). Below the bar the shared `SearchResults` body rides
 * inside the shared `FilterSheet` (the
 * same categories, Unread/Flagged/attachment toggles the
 * inboxes use); pass no `filter` to drop the chrome. Desktop reuses the same
 * `SearchResults` body in the list pane. Presentational and prop-driven.
 *
 * With no filter on, the filter row belongs to the empty field: the moment
 * something is typed, the results and their "Make this a filter" affordance take
 * the space. A filter that is on limits the search, so its row stays, and an
 * empty result offers to clear it.
 *
 * Completions for what is being typed sit between the field and the body, so
 * the list takes its own space rather than covering either of them.
 *
 * Search scope passes straight through, so the phone tier holds spam out,
 * offers it and labels provenance on exactly the same terms as desktop.
 */
export function MobileSearchView({
	value,
	onChange,
	onClear,
	onCancel,
	filter,
	recentSearches,
	onPickRecent,
	sections,
	loading,
	resultsFor,
	failure,
	onSelectResult,
	tokens,
	chips,
	onRemoveChip,
	scope,
	makeFilter,
	footer,
	suggest,
}: MobileSearchViewProps) {
	const hasQuery = value.trim().length > 0;
	const body = (
		<div className="pb-[var(--app-tab-bar,0px)]">
			<SearchResults
				value={value}
				recentSearches={recentSearches}
				onPickRecent={onPickRecent}
				sections={sections}
				loading={loading}
				resultsFor={resultsFor}
				failure={failure}
				onSelectResult={onSelectResult}
				tokens={tokens}
				scope={scope}
				makeFilter={makeFilter}
				onClearFilter={
					filter && isNarrowing(filter) ? filter.onClear : undefined
				}
				footer={footer}
			/>
		</div>
	);

	return (
		<article className="flex h-full w-full min-w-0 flex-col bg-background">
			<header className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-card px-3">
				<div className="min-w-0 flex-1">
					<SearchBar
						value={value}
						onChange={onChange}
						onClear={onClear}
						chips={chips}
						onRemoveChip={onRemoveChip}
						globalFocusKey={false}
						showClearButton={false}
						suggest={suggest}
						submitOnEnter
					/>
				</div>
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={onCancel}
					aria-label="Clear and close search"
					className="-mr-1 shrink-0"
				>
					<X />
				</Button>
			</header>

			{filter ? (
				<FilterPanelBoundary>
					<FilterSheet {...filter} hideChrome={hasQuery}>
						{body}
					</FilterSheet>
				</FilterPanelBoundary>
			) : (
				<div className="flex-1 overflow-y-auto">{body}</div>
			)}
		</article>
	);
}
