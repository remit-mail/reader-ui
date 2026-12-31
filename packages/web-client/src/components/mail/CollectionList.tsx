/**
 * CollectionList — a FLAT list that spans accounts: the unified inbox, the
 * starred mail, or one label's mail, newest first and paged.
 *
 * What it lists, counts and narrows by comes from `useCollectionList`, where
 * every criterion is a parameter of the one listing request (#308, #1128). Every
 * row names its thread, which is the whole address a conversation opens by, so
 * a message filed outside the inbox opens like any other.
 *
 * The shared `MailViewChrome` owns the `MailListHeader` and the filter expando;
 * the kit `MessageListPane` owns the loading / empty / error chrome and the
 * keyboard hints, with a `listBody` so the real rows render at every width.
 *
 * The unified inbox adds what only it has: the account each row belongs to, a
 * refresh over the accounts that feed it, and the first sync.
 */
import {
	Badge,
	flaggedFilterConfig,
	inboxFilterConfig,
	ListSyncing,
	MessageListEmpty,
	MessageListPane,
	RefreshButton,
	type SearchResult,
	SpamResultsOffer,
	type ThreadRowData,
	type Verb,
} from "@remit/ui";
import {
	type ComponentProps,
	type RefObject,
	useCallback,
	useMemo,
	useRef,
} from "react";
import { useBackLeavesSelection } from "../../hooks/useBackLeavesSelection";
import type { CollectionListData } from "../../hooks/useCollectionList";
import type { OnDeleteMessages } from "../../hooks/useDeleteMessages";
import {
	isSyncingPhase,
	useInitialSyncProgress,
} from "../../hooks/useInitialSyncProgress";
import { useLayoutTier } from "../../hooks/useLayoutTier";
import { useListPlace } from "../../hooks/useListPlace";
import type { useMoveMessages } from "../../hooks/useMoveMessages";
import { useRefreshControl } from "../../hooks/useRefreshControl";
import { useRowSwipes } from "../../hooks/useRowSwipes";
import type { TriageContextUpdate } from "../../hooks/useTriageLayer";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import type { ThreadCollection } from "../../lib/collection-criteria";
import { whyItFailed } from "../../lib/error-classifier";
import { useListHeaderChrome } from "../../lib/list-header-chrome";
import { useMailContext } from "../../lib/mail-context";
import { useMailFreshness } from "../../lib/mail-freshness";
import { accountTags, unmutedAccounts } from "../../lib/unified-inbox";
import { wizardSelectionFrom } from "../../lib/wizard-selection";
import {
	type OpenThreadTarget,
	useScopeSearchToMailbox,
	useSelectionWizard,
} from "../../routing";
import { LoadMore } from "./LoadMore";
import { MailViewChrome } from "./MailViewChrome";
import type { MessageListCommands } from "./MessageList";
import { MessageRow } from "./MessageRow";
import { PullToRefresh } from "./PullToRefresh";
import { SelectionWizardHost } from "./SelectionWizardHost";
import {
	type OpenMessageOptions,
	ThreadListInteraction,
	ThreadListSelectionBar,
	useThreadListSelection,
} from "./ThreadListInteraction";

/**
 * The wizard this view's verbs walk, and the one its search entry lands on.
 *
 * The bar's Delete and Mark read open it on the ticked rows, so a bulk action
 * here is reviewed exactly as it is on the mailbox list. The list header also
 * offers "make this a filter" wherever a search is active, and the step that
 * affordance pushes has to be answered on the view that offered it — an
 * affordance whose press lands on nothing is the dead button clause 1.7 exists
 * to prevent. A collection spans accounts and mailboxes, so a rule made from the
 * ticked rows has no single account to belong to; a rule made from the query
 * belongs to the account the query names, which the host reads for itself.
 */
function CollectionWizardHost({
	rows,
	verb,
}: {
	rows: readonly ThreadRowData[];
	verb: Verb;
}) {
	const { selectedIds, isSelecting, exitSelection } = useThreadListSelection();
	useBackLeavesSelection(isSelecting, exitSelection);
	const selection = useMemo(
		() => wizardSelectionFrom(rows, selectedIds),
		[rows, selectedIds],
	);
	return (
		<SelectionWizardHost
			verb={verb}
			selection={selection}
			selectionRestriction="spansAccounts"
			onFinished={exitSelection}
		/>
	);
}

/**
 * The pane, or the results panel in its place while a query is being typed. It
 * reads the header's chrome, so it renders below `MailViewChrome`.
 */
function CollectionMessageListPane(
	props: ComponentProps<typeof MessageListPane>,
) {
	const { searchResults } = useListHeaderChrome();
	return (
		<MessageListPane
			{...props}
			listState={searchResults ? "ready" : props.listState}
			stale={props.stale && !searchResults}
			listBody={searchResults ?? props.listBody}
		/>
	);
}

function CollectionListEnd() {
	const { listEnd } = useListHeaderChrome();
	const { isSelecting } = useThreadListSelection();
	return !isSelecting && listEnd;
}

interface CollectionListProps {
	collection: ThreadCollection;
	/** What the list header and the empty state call the collection. */
	title: string;
	/** The rows, the filters and the request behind them, held by the pane. */
	list: CollectionListData;
	selectedMessageId?: string;
	/**
	 * Opens a row. Every row names its thread, so a message filed outside
	 * the inbox opens by exactly the same route as one inside it.
	 */
	onOpenThread?: (
		target: OpenThreadTarget,
		options?: OpenMessageOptions,
	) => void;
	/** The row to come back to when the list takes the open mail's place. */
	returnTo?: RefObject<string | undefined>;
	/** Where the list publishes the commands the keyboard layer drives. */
	commandsRef?: RefObject<MessageListCommands | null>;
	/** Cursor / selection / display order, reported up to the triage layer. */
	onTriageContextChange?: (context: TriageContextUpdate) => void;
	onDeleteMessages: OnDeleteMessages;
	onMoveMessages: ReturnType<typeof useMoveMessages>["moveMessages"];
}

export function CollectionList({
	collection,
	title,
	list,
	selectedMessageId,
	onOpenThread,
	returnTo,
	commandsRef,
	onTriageContextChange,
	onDeleteMessages,
	onMoveMessages,
}: CollectionListProps) {
	const {
		rows,
		searchResults,
		spamOffer,
		unreadCount,
		shownSearch,
		searchText,
		listFilter,
		selectedCategory,
		activeFilters,
		selectCategory,
		toggleFilter,
		clearFilters,
		isLoading,
		isOffline,
		isError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		reach,
	} = list;
	const { accounts } = useMailContext();
	const tier = useLayoutTier();
	const wizard = useSelectionWizard();
	const scopeSearchToMailbox = useScopeSearchToMailbox();

	const openRow = useCallback(
		(id: string, options?: OpenMessageOptions) => {
			const threadId = rows.find((row) => row.id === id)?.threadId;
			if (!threadId) return;
			onOpenThread?.({ threadId, messageId: id }, options);
		},
		[rows, onOpenThread],
	);

	// The results panel; each result carries the thread it belongs to.
	const openResult = useCallback(
		(result: SearchResult) => {
			const threadId =
				result.threadId ?? rows.find((row) => row.id === result.id)?.threadId;
			if (!threadId) return;
			onOpenThread?.({ threadId, messageId: result.id });
		},
		[rows, onOpenThread],
	);

	const isUnifiedInbox = "muted" in collection;
	const swipesFor = useRowSwipes({
		reach,
		onDeleteMessages,
		onMoveMessages,
	});
	const preset = useMemo(
		() => (isUnifiedInbox ? inboxFilterConfig() : flaggedFilterConfig()),
		[isUnifiedInbox],
	);

	const feeding = useMemo(
		() => (isUnifiedInbox ? unmutedAccounts(accounts) : []),
		[isUnifiedInbox, accounts],
	);
	const feedingIds = useMemo(
		() => feeding.map((account) => account.accountId),
		[feeding],
	);
	const accountBadges = useMemo(
		() =>
			new Map(
				[...accountTags(feeding)].map(([accountId, tag]) => [
					accountId,
					<Badge
						variant="secondary"
						key={accountId}
						className="max-w-28 shrink-0"
					>
						<span className="truncate">{tag}</span>
					</Badge>,
				]),
			),
		[feeding],
	);

	// Starred and a label list the mail of every account, muted ones as well.
	const refreshIds = useMemo(
		() =>
			isUnifiedInbox
				? feedingIds
				: accounts.map((account) => account.accountId),
		[isUnifiedInbox, feedingIds, accounts],
	);
	const { hasNewMail } = useMailFreshness();
	const {
		state: refreshState,
		errorMessage: refreshError,
		refresh,
	} = useRefreshControl(refreshIds, { reload: refetch });
	// Memoized: a fresh element would re-render every consumer of the header's
	// chrome, the rows among them.
	const pullsToRefresh = tier === "phone";
	const refreshControl = useMemo(
		() =>
			isUnifiedInbox && !pullsToRefresh ? (
				<RefreshButton
					state={refreshState}
					onRefresh={refresh}
					label="Refresh unified inbox"
					errorMessage={refreshError}
					hasUpdate={hasNewMail(feedingIds)}
				/>
			) : undefined,
		[
			isUnifiedInbox,
			pullsToRefresh,
			refreshState,
			refresh,
			refreshError,
			hasNewMail,
			feedingIds,
		],
	);

	// "No messages" is a claim about the reader's mail, so an empty unified inbox
	// waits until the server says no first sync is running (#452). The accounts'
	// own phase is a snapshot, but it is enough to ask before the list answers.
	const isEmpty = !isLoading && !isOffline && !isError && rows.length === 0;
	const isBareEmpty = isUnifiedInbox && isEmpty && !listFilter && !searchText;
	const sync = useInitialSyncProgress(
		feedingIds,
		isBareEmpty || feeding.some((account) => isSyncingPhase(account.syncPhase)),
	);
	const isFirstSync = isBareEmpty && sync.syncing;

	// A token the request cannot carry, or spam held back, can leave a page empty
	// while a later one matches, so an empty page keeps its way to the next.

	const listState = isOffline
		? "offline"
		: isError
			? "error"
			: isLoading || (isBareEmpty && !sync.resolved)
				? "loading"
				: isEmpty && !isFirstSync && !spamOffer && !hasNextPage
					? "empty"
					: "ready";

	const failure = isError
		? { message: whyItFailed(error), onRetry: refetch }
		: undefined;

	const handleReportError = useCallback(() => {
		const url = buildGitHubIssueUrl(buildBugReportContext());
		window.open(url, "_blank", "noopener,noreferrer");
	}, []);

	const loadMore = useMemo(
		() =>
			hasNextPage ? (
				<LoadMore
					isLoading={isFetchingNextPage}
					hasFailed={isFetchNextPageError}
					onLoadMore={fetchNextPage}
				/>
			) : undefined,
		[hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError],
	);

	const scroller = useRef<HTMLDivElement>(null);
	useListPlace({ scroller, search: shownSearch.query, returnTo });

	const listBody = (
		<div className="flex h-full min-h-0 flex-col">
			{spamOffer && (
				<SpamResultsOffer
					count={spamOffer.count}
					onScopeToSpam={() =>
						scopeSearchToMailbox(spamOffer.mailboxId, shownSearch.query)
					}
				/>
			)}
			<div
				// The answer to another search starts at its top.
				key={shownSearch.query}
				ref={scroller}
				className="flex-1 overflow-y-auto pb-[var(--app-tab-bar,0px)] scroll-pb-[var(--app-tab-bar,0px)]"
			>
				{isEmpty && (
					<MessageListEmpty
						filter={listFilter}
						scopeLabel={title}
						searchQuery={searchText || undefined}
					/>
				)}
				<div className="grid gap-0.5 px-2">
					{rows.map((thread) => (
						<MessageRow
							key={thread.id}
							thread={thread}
							active={thread.id === selectedMessageId}
							badge={
								thread.accountId
									? accountBadges.get(thread.accountId)
									: undefined
							}
							onClick={() => openRow(thread.id)}
							swipesFor={swipesFor}
						/>
					))}
				</div>
				{loadMore}
				<CollectionListEnd />
			</div>
		</div>
	);

	const interactiveList = (
		<ThreadListInteraction
			selectedMessageId={selectedMessageId}
			rows={rows}
			onOpen={openRow}
			onDeleteMessages={onDeleteMessages}
			onSelectionVerb={wizard.start}
			commandsRef={commandsRef}
			onTriageContextChange={onTriageContextChange}
		>
			<CollectionMessageListPane
				listState={listState}
				stale={shownSearch.answer === "kept"}
				listFilter={listFilter}
				// A collection spans accounts and folders, so it is never "this
				// mailbox". It names itself.
				listScopeLabel={title}
				// The typed tokens narrow the list too, but `listFilter` already
				// names them, and a headline saying one narrowing twice reads as two.
				searchQuery={searchText || undefined}
				errorMessage={failure?.message}
				onRetry={failure?.onRetry}
				onReportError={handleReportError}
				isDesktop={tier === "desktop"}
				selectionBar={<ThreadListSelectionBar title={title} />}
				listBody={isFirstSync ? <ListSyncing sync={sync} /> : listBody}
			/>
			<CollectionWizardHost rows={rows} verb={wizard.verb} />
		</ThreadListInteraction>
	);

	return (
		<MailViewChrome
			title={title}
			unreadCount={unreadCount}
			preset={preset}
			selectedCategory={selectedCategory}
			activeFilters={activeFilters}
			onSelectCategory={selectCategory}
			onToggleFilter={toggleFilter}
			onClearFilters={clearFilters}
			shownSearch={shownSearch}
			searchResults={searchResults}
			searchLoading={isLoading}
			searchFailure={isOffline ? "offline" : failure}
			onSelectSearchResult={openResult}
			// A committed search renders in this view's own rows (`rows` already
			// narrows to the query above), so the multi-select toolbar stays
			// reachable exactly as it does on the mailbox route (#212). The
			// results panel stays for the typing/uncommitted state only.
			searchResultsInBody
			loadMore={loadMore}
			spamOffer={spamOffer}
			refreshControl={refreshControl}
		>
			{pullsToRefresh ? (
				<PullToRefresh onRefresh={refresh}>{interactiveList}</PullToRefresh>
			) : (
				interactiveList
			)}
		</MailViewChrome>
	);
}
