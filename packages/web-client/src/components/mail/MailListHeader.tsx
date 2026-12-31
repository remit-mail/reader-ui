/**
 * MailListHeader — the header-only list-pane shell shared by every list view.
 *
 * Renders the title, unread count and search field, and the `<section>`
 * column shell. It owns no filter surface:
 * `MailViewChrome` slots a `FilterSheet` into the body.
 *
 * Search comes from `MailContext` (one source of truth, mirrored to the URL).
 * Search in the bar at the bottom opens it: on phone as a full-screen
 * `MobileSearchView` takeover, on tablet, and in a view without
 * `searchResults`, as a field in the title's place; tablet
 * and desktop keep the inline header search
 * and, once a query is present, swap the list-pane body to the same kit
 * `SearchResults` sections. Consumers feed the filter chrome and query-narrowed
 * results; both tiers render identical rows.
 *
 * The field offers what the search API can be told: token names for a bare word,
 * that token's values once its name is committed.
 *
 * An active query owns the pane. `MakeFilterAction` takes the filter chrome's
 * place, or on a phone stands below the last result, and the pane mounts it
 * itself so it is there for every search on every view, whichever body is
 * showing the results. A filter that is on still limits
 * the search, so `FilterSummary` stands above it.
 *
 * Results render as one section; an empty section drops out kit-side.
 *
 * This is also the one place the route's scope reaches the results list, so both
 * tiers agree on it: a global search labels every row with the folder it came
 * from and offers the spam it held out, and a scoped search does neither. See
 * `resultsScopeForRoute` and `lib/spam-offer.ts`.
 */
import {
	Button,
	type FilterSheetProps,
	FilterSummary,
	FilterToggle,
	isConvertible,
	MakeFilterAction,
	type MakeFilterActionProps,
	MobileSearchView,
	makeFilterBlockedCopy,
	SEARCHING_OVER_FIELD,
	SearchBar,
	type SearchCaretRequest,
	type SearchFailure,
	type SearchFieldSuggest,
	SearchingStatus,
	type SearchResult,
	type SearchResultSection,
	SearchResults,
	type SearchScope,
	type Suggestion,
} from "@remit/ui";
import { X } from "@remit/ui/icons";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import { isSinglePaneTier, useLayoutTier } from "../../hooks/useLayoutTier";
import { useKeepResultPlace } from "../../hooks/useListPlace";
import { useSearchScope } from "../../hooks/useSearchScope";
import { useSearchSuggestions } from "../../hooks/useSearchSuggestions";
import { useSearchTokenContext } from "../../hooks/useSearchTokenContext";
import type { ShownSearch } from "../../hooks/useShownSearch";
import {
	type ListHeaderChrome,
	ListHeaderChromeContext,
} from "../../lib/list-header-chrome";
import { useMailContext } from "../../lib/mail-context";
import { convertSearchToRule } from "../../lib/organize/search-to-rule";
import {
	loadRecentSearches,
	saveRecentSearch,
} from "../../lib/recent-searches";
import { SearchConversionContext } from "../../lib/search-conversion";
import { resultsScopeForRoute, routeMailboxId } from "../../lib/search-scope";
import {
	activeSearchTerm,
	applySearchSuggestion,
} from "../../lib/search-suggestions";
import { showInlineSearchResults } from "../../lib/search-surface";
import {
	parseSearchTokens,
	removeSearchToken,
	searchTokenLabel,
} from "../../lib/search-tokens";
import type { SpamOffer } from "../../lib/spam-offer";
import {
	useBrowsedList,
	useOpenWizard,
	useScopeSearchToMailbox,
} from "../../routing";

export interface MailListHeaderProps {
	title: string;
	/**
	 * Unread count beside the title. `null` is the one way to say the number is
	 * not known, and the header then shows none: a count the server has not
	 * answered is never replaced by a figure derived from the rows that happen to
	 * be loaded (#308). Required so a caller that has no number says so.
	 */
	unreadCount: number | null;
	/** The list body (filter sheet / sections / virtualized rows). */
	children: ReactNode;
	/** Filter chrome for the phone search takeover. Omit to drop the filter row. */
	searchFilter?: Omit<FilterSheetProps, "children">;
	/**
	 * The search the results answer. It stays the previous one until the text in
	 * the field has an answer of its own.
	 */
	shownSearch: ShownSearch;
	/**
	 * Literal/instant results — the "Top matches" section. Leave it out where the
	 * rows aren't all messages, as in Drafts: the list then narrows under the field.
	 */
	searchResults?: SearchResult[];
	searchLoading?: boolean;
	searchFailure?: SearchFailure;
	onSelectSearchResult?: (result: SearchResult) => void;
	/**
	 * The body renders the committed search itself as a selectable list — the
	 * mailbox route's `MessageList` and the unified inbox and Starred's own rows
	 * filter to the search and host the multi-select toolbar and (on the mailbox
	 * route) the "Select all N matching" escalation (#212). When set, a committed
	 * query keeps the body on tablet/desktop instead of swapping in the read-only
	 * `SearchResults` panel; the panel still shows while the query is being typed
	 * (uncommitted). A view whose body is not a search-result list leaves this
	 * unset and keeps the panel for every query.
	 */
	searchResultsInBody?: boolean;
	/** The control for the next page of matches, while there is one. */
	loadMore?: ReactNode;
	/**
	 * The Spam offer this view is making, if any: where "Go to Spam" lands and
	 * how much of the search sits there, counted by the server over every junk
	 * folder it reached. Only the global scope holds spam out, so only the
	 * unified inbox passes one; every other view leaves it unset and no offer is
	 * made.
	 */
	spamOffer?: SpamOffer;
	/**
	 * The refresh control for this view — the mailbox route and the unified inbox
	 * pass one, scoped to the account(s) they show; a view with nothing
	 * account-scoped to refresh (Starred) leaves it unset.
	 */
	refreshControl?: ReactNode;
}

interface HeaderSearchState {
	suggest: SearchFieldSuggest;
	/** Enter runs the query as typed, on a phone. */
	submitOnEnter: boolean;
	/** Drop the query and put the field away. */
	onClose: () => void;
	/** The answer to the text in the field is on its way. */
	isSearching: boolean;
}

const HeaderSearchContext = createContext<HeaderSearchState | null>(null);

// Only `MailListHeader` puts these slots on the chrome, and it does so inside
// its own provider, so there is no reachable path here without one. Say so
// rather than rendering nothing: a search field that silently disappears is
// indistinguishable from a view that has no search.
const useHeaderSearch = (): HeaderSearchState => {
	const search = useContext(HeaderSearchContext);
	if (!search)
		throw new Error(
			"A list header slot rendered outside MailListHeader's HeaderSearchContext provider",
		);
	return search;
};

/**
 * Reads whether a search is running itself, so the chrome stays the same object.
 * On a phone it stands below the rows, and the field says it instead.
 */
function ListHeaderMakeFilter(props: MakeFilterActionProps) {
	const { isSearching } = useHeaderSearch();
	const tier = useLayoutTier();
	return (
		<MakeFilterAction {...props} searching={isSearching && tier !== "phone"} />
	);
}

/**
 * The expanded field, which subscribes to its own state instead of being handed
 * it (#506).
 *
 * What is typed, where the caret is and which suggestion is highlighted change
 * on every keystroke and belong to the field alone. Building the field into the
 * chrome object made each of those a new chrome, and the chrome reaches the
 * virtualized list through context, so the list re-rendered for a character it
 * does not show. The chrome carries the slot; the slot reads the rest itself.
 */
function ListHeaderSearchField() {
	const search = useHeaderSearch();
	const { searchInput, onSearchChange } = useMailContext();
	const tier = useLayoutTier();
	return (
		<>
			<div className="relative min-w-0 flex-1">
				<SearchBar
					value={searchInput}
					onChange={onSearchChange}
					// Escape empties the field like Backspace does, and it stays.
					onClear={() => onSearchChange("")}
					globalFocusKey={false}
					showClearButton={false}
					suggest={search.suggest}
					submitOnEnter={search.submitOnEnter}
				/>
				{tier === "phone" && (
					<SearchingStatus
						searching={search.isSearching}
						className={SEARCHING_OVER_FIELD}
					/>
				)}
			</div>
			<Button
				variant="ghost"
				size="icon-lg"
				onClick={search.onClose}
				aria-label="Close search"
				className="size-11 shrink-0"
			>
				<X className="size-5" />
			</Button>
			<FilterToggle />
		</>
	);
}

export function MailListHeader({
	title,
	unreadCount,
	children,
	searchFilter,
	shownSearch,
	searchResults,
	searchLoading,
	searchFailure,
	onSelectSearchResult,
	searchResultsInBody = false,
	loadMore,
	spamOffer,
	refreshControl,
}: MailListHeaderProps) {
	const {
		accounts,
		resultFolderIndex,
		searchQuery,
		searchInput,
		onSearchChange,
		searchOpen,
		onCloseSearch,
		onLeaveSearch,
	} = useMailContext();
	const tokenContext = useSearchTokenContext();
	const scopeSearchToMailbox = useScopeSearchToMailbox();
	const tier = useLayoutTier();
	const [recentSearches, setRecentSearches] = useState(loadRecentSearches);
	const openWizard = useOpenWizard();
	const keepResultPlace = useKeepResultPlace(shownSearch.query);

	// What the box offers for the term being typed. The field says where the
	// caret is; the caret decides whether the offer is a token name or one
	// token's values, and picking one replaces that term and leaves the caret
	// ready for the next. Typing always wins — the list only ever inserts, and a
	// term it has nothing for leaves the field the plain text box it is.
	//
	// An empty field belongs to the recent searches and the filter row, as it
	// does everywhere else in this pane, so the offer starts with the first
	// character typed. The caret on the whitespace after a finished token is a
	// term of its own, which is where the whole vocabulary is offered again —
	// except on a phone, whose keyboard adds that space after every word it
	// completes, so the vocabulary would cover the results of a finished query.
	const [caretPosition, setCaretPosition] = useState(0);
	const [fieldFocused, setFieldFocused] = useState(false);
	const [caretRequest, setCaretRequest] = useState<
		SearchCaretRequest | undefined
	>(undefined);
	const caret = (searchOpen ? searchOpen.caret : undefined) ?? caretRequest;
	const suggestions = useSearchSuggestions({
		query: searchInput,
		cursor: caretPosition,
		enabled:
			fieldFocused &&
			searchInput.trim().length > 0 &&
			(tier !== "phone" ||
				activeSearchTerm(searchInput, caretPosition).raw !== ""),
	});
	const applySuggestion = useCallback(
		(suggestion: Suggestion) => {
			const applied = applySearchSuggestion(
				searchInput,
				caretPosition,
				suggestion,
			);
			onSearchChange(applied.query);
			setCaretRequest({
				cursor: applied.cursor,
				onHandled: () => setCaretRequest(undefined),
			});
		},
		[searchInput, caretPosition, onSearchChange],
	);
	// Its own context rather than the chrome: a new offer repaints the field and
	// leaves the list under it alone.
	const searchSuggest = useMemo<SearchFieldSuggest>(
		() => ({
			suggestions,
			onPick: applySuggestion,
			onCaretChange: setCaretPosition,
			onFocusChange: setFieldFocused,
			...(caret ? { caret } : {}),
		}),
		[suggestions, applySuggestion, caret],
	);
	const hasQuery = searchInput.trim().length > 0;
	const isSearching =
		hasQuery && (shownSearch.answer !== "answered" || searchLoading === true);
	const headerSearch = useMemo<HeaderSearchState>(
		() => ({
			suggest: searchSuggest,
			submitOnEnter: tier === "phone",
			onClose: onLeaveSearch,
			isSearching,
		}),
		[searchSuggest, tier, onLeaveSearch, isSearching],
	);
	// Filter tokens (`from:`, `has:attachment`, `account:`, …) parsed live from
	// the typed query render as removable chips above the sections; removing one
	// edits the query text directly, which re-parses on the next render. The
	// parse runs through `useSearchTokenContext`, the same one the engines use,
	// so a chip appears only for a term that is actually being applied — on a
	// scoped view `in:` is not resolved and so is never chipped here.
	// Memoized on the stable name indexes (not the fresh context object) so the
	// filter dialog receives a stable parse and does not re-run its seed preview
	// every render.
	const { mailboxesByName, accountsByName } = tokenContext;
	const parsed = useMemo(
		() => parseSearchTokens(searchInput, { mailboxesByName, accountsByName }),
		[searchInput, mailboxesByName, accountsByName],
	);
	const tokenChips = useMemo(
		() =>
			parsed.tokens.map((token) => ({
				label: searchTokenLabel(token),
				onRemove: () => onSearchChange(removeSearchToken(searchInput, token)),
			})),
		[parsed, searchInput, onSearchChange],
	);
	const topMatches = useMemo(() => searchResults ?? [], [searchResults]);
	// Offer the section while a query is present; the kit drops it when empty and
	// shows its empty state. The empty-query case (recent searches) is the kit's job.
	const sections = useMemo<SearchResultSection[]>(
		() =>
			hasQuery
				? [
						{
							id: "top",
							// A phone has no room for a heading over the only section.
							label: tier === "phone" ? undefined : "Top matches",
							results: topMatches,
						},
					]
				: [],
		[hasQuery, tier, topMatches],
	);
	const resultsFor =
		shownSearch.answer === "kept" ? shownSearch.query : undefined;

	// The mailbox's appointed role is what lets a search scoped to Spam show its
	// rows rather than drop them.
	const { scope } = useSearchScope(accounts);
	const browsed = useBrowsedList();
	// The search the rows answer names the folder they are from.
	const namedMailboxId = useMemo(
		() =>
			parseSearchTokens(shownSearch.query, { mailboxesByName }).tokens.find(
				(token) => token.type === "in",
			)?.mailboxId,
		[shownSearch.query, mailboxesByName],
	);
	const scopedMailboxId = routeMailboxId(browsed) ?? namedMailboxId;
	const scopedRole = scopedMailboxId
		? resultFolderIndex.get(scopedMailboxId)?.role
		: undefined;
	const routeScope = useMemo(
		() =>
			resultsScopeForRoute(
				browsed,
				scope,
				scopedRole,
				namedMailboxId !== undefined,
			),
		[browsed, scope, scopedRole, namedMailboxId],
	);

	// The offer is made for the search the rows answer, so that is the query it
	// carries into Spam. Both halves come from the view that owns the search: the number
	// is the server's count of every junk folder it reached, and the destination
	// the folder holding most of them. Counting the rows this panel happens to
	// hold would count a page and call it a folder (#313).
	const offer = routeScope.kind === "global" ? spamOffer : undefined;
	const resultsScope = useMemo<SearchScope>(
		() =>
			offer
				? {
						kind: "global",
						spamCount: offer.count,
						onScopeToSpam: () =>
							scopeSearchToMailbox(offer.mailboxId, shownSearch.query),
					}
				: routeScope,
		[offer, routeScope, scopeSearchToMailbox, shownSearch.query],
	);

	// Make-this-a-filter (#477 clause 1.8): the search is the wizard's second
	// entry. It opens on the properties step with the clauses `convertSearchToRule`
	// derives from the query, nothing ticked, and the notice for what the query
	// could not be turned into. The conversion is computed once, here, and reaches
	// the wizard through its own context — the reason the affordance gives and the
	// clauses the wizard seeds from are the same answer, without the per-keystroke
	// object riding on the chrome the list reads.
	//
	// It belongs to the search, not to any one way of showing it. The affordance
	// therefore sits in the pane, above whichever body is up — the read-only
	// results panel, or a list whose own rows narrow to the committed query — and
	// is mounted on the same condition as the query itself. Rendering it inside
	// the results panel made it a mailbox's flash: the panel shows while the query
	// is being typed and hands back to `MessageList` the moment the query commits
	// to the URL, taking the affordance down with it a few hundred milliseconds
	// after it appeared. Mounting it here instead keeps it up through that
	// hand-back on every view.
	const conversion = useMemo(() => convertSearchToRule(parsed), [parsed]);
	const searchConversion = hasQuery ? conversion : undefined;
	// The wizard is a full-screen surface, so the phone takeover it was pressed
	// from stands down rather than sitting under it — and the list underneath,
	// which hosts the wizard, is mounted again by the time the step lands.
	const openFilterWizard = useCallback(() => {
		onCloseSearch();
		openWizard("properties", "search");
	}, [openWizard, onCloseSearch]);
	// Keyed on the copy the affordance shows, not on the conversion it is derived
	// from: the conversion is a fresh object for every character typed, while the
	// reason it yields is the same string for all of them, and this row travels to
	// the virtualized list on the chrome (#506).
	const blockedReason = isConvertible(conversion)
		? undefined
		: makeFilterBlockedCopy(
				conversion.droppedFacets.map((facet) => facet.label),
			);
	const makeFilter = useMemo(
		() => (hasQuery ? { onClick: openFilterWizard, blockedReason } : undefined),
		[hasQuery, blockedReason, openFilterWizard],
	);
	// Handed to the bar rather than rendered here: the bar knows whether rows
	// are ticked, and a selection's own verbs own the surface while they are up.
	const makeFilterAction = useMemo(
		() => (makeFilter ? <ListHeaderMakeFilter {...makeFilter} /> : null),
		[makeFilter],
	);

	// Tablet + desktop keep the inline toolbar search; while a query is being
	// typed the list-pane body swaps to the same sectioned results the phone
	// takeover shows, under the same FilterSheet. A view whose own body renders
	// the committed search as a selectable list (`searchResultsInBody` — the
	// mailbox route, the unified inbox, Starred) keeps the panel only until the
	// query commits to the URL, then hands back to its own rows so multi-select
	// (and, on the mailbox route, the "Select all N matching" escalation) is
	// reachable (#212). Clearing the query restores the normal list.
	const showInlineResults = showInlineSearchResults({
		tier,
		hasLiveInput: hasQuery,
		hasCommittedQuery: searchQuery.trim().length > 0,
		bodyRendersCommittedResults: searchResultsInBody,
	});
	const handleSelectInlineResult = useCallback(
		(result: SearchResult) => {
			setRecentSearches(saveRecentSearch(searchInput));
			onSelectSearchResult?.(result);
		},
		[searchInput, onSelectSearchResult],
	);
	const results = useMemo(
		() => (
			<SearchResults
				value={searchInput}
				sections={sections}
				loading={searchLoading}
				resultsFor={resultsFor}
				failure={searchFailure}
				onSelectResult={handleSelectInlineResult}
				tokens={tokenChips}
				scope={resultsScope}
				footer={loadMore}
			/>
		),
		[
			searchInput,
			sections,
			searchLoading,
			resultsFor,
			searchFailure,
			handleSelectInlineResult,
			tokenChips,
			resultsScope,
			loadMore,
		],
	);
	// The header lives inside `children`, because the selection it shows does, so
	// swapping the body out from here would take the header with it — the pane
	// would lose its title, its search field mid-keystroke, and its selection bar.
	// The view gets the panel through the chrome and puts it where its rows go.
	const resultsPane = useMemo(
		() =>
			showInlineResults ? (
				<div className="h-full overflow-y-auto pb-[var(--app-tab-bar,0px)] scroll-pb-[var(--app-tab-bar,0px)]">
					{results}
				</div>
			) : null,
		[showInlineResults, results],
	);

	// Desktop mounts the app top bar, which owns search for the whole shell — the
	// list header shows no field there, so the page never has two search inputs
	// competing for "/" and for focus. Below desktop Search in the bar opens it: on
	// phone the full-screen takeover above, on tablet a field over the title.
	// `isSinglePaneTier` is the same predicate the shell gates the top bar on, so
	// the two cannot drift into zero or two fields.
	const ownsSearch = isSinglePaneTier(tier);
	const searchExpanded = ownsSearch && (searchOpen !== false || hasQuery);
	const chrome = useMemo<ListHeaderChrome>(
		() => ({
			title,
			searchResults: resultsPane,
			idleSlot: (
				<>
					<FilterSummary />
					{tier !== "phone" && makeFilterAction}
				</>
			),
			listEnd: tier === "phone" && makeFilterAction,
			titleMeta: (
				<>
					{unreadCount === null ||
					(tier === "phone" && unreadCount === 0) ? null : (
						<span className="shrink-0 text-xs text-faint">
							{unreadCount.toLocaleString()} unread
						</span>
					)}
					<FilterToggle />
					{refreshControl}
				</>
			),
			searchField: searchExpanded && <ListHeaderSearchField />,
		}),
		[
			title,
			unreadCount,
			tier,
			searchExpanded,
			resultsPane,
			makeFilterAction,
			refreshControl,
		],
	);

	if (
		tier === "phone" &&
		searchOpen &&
		searchOpen.as === "screen" &&
		searchResults
	) {
		const handleSelectResult = (result: SearchResult) => {
			setRecentSearches(saveRecentSearch(searchInput));
			// The open email puts this screen away.
			keepResultPlace(result.id);
			onSelectSearchResult?.(result);
		};
		return (
			<HeaderSearchContext.Provider value={headerSearch}>
				<SearchConversionContext.Provider value={searchConversion}>
					<ListHeaderChromeContext.Provider value={chrome}>
						<MobileSearchView
							value={searchInput}
							onChange={onSearchChange}
							onClear={() => onSearchChange("")}
							onCancel={onLeaveSearch}
							filter={searchFilter}
							recentSearches={recentSearches}
							onPickRecent={onSearchChange}
							makeFilter={makeFilter}
							searching={isSearching}
							sections={sections}
							loading={searchLoading}
							resultsFor={resultsFor}
							failure={searchFailure}
							onSelectResult={handleSelectResult}
							tokens={tokenChips}
							scope={resultsScope}
							footer={loadMore}
							suggest={searchSuggest}
						/>
					</ListHeaderChromeContext.Provider>
				</SearchConversionContext.Provider>
			</HeaderSearchContext.Provider>
		);
	}

	return (
		<HeaderSearchContext.Provider value={headerSearch}>
			<SearchConversionContext.Provider value={searchConversion}>
				<ListHeaderChromeContext.Provider value={chrome}>
					<section className="relative flex h-full w-full flex-col">
						<div className="min-h-0 flex-1">{children}</div>
					</section>
				</ListHeaderChromeContext.Provider>
			</SearchConversionContext.Provider>
		</HeaderSearchContext.Provider>
	);
}
