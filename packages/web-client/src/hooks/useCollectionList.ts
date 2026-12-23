import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type MessageListFilter,
	partitionSpamResults,
	type SearchResult,
	type ThreadRowData,
} from "@remit/ui";
import { useCallback, useMemo, useState } from "react";
import {
	collectionCriteria,
	listReach,
	type ThreadCollection,
} from "../lib/collection-criteria";
import { listNarrowing } from "../lib/list-narrowing";
import { useMailContext } from "../lib/mail-context";
import { shouldRequestResultCount } from "../lib/result-count";
import { junkMailboxIds, resolveResultFolder } from "../lib/result-folder";
import type { ListReach } from "../lib/row-swipes";
import { rowToSearchResult } from "../lib/search-result";
import { parseSearchTokens } from "../lib/search-tokens";
import { type SpamOffer, spamOfferFromCounts } from "../lib/spam-offer";
import { dedupeByThread } from "../lib/starred-rows";
import { matchesSearchTokens, toThreadRowData } from "../lib/thread-rows";
import {
	useCollectionThreads,
	useCollectionUnreadCount,
} from "./useCollectionThreads";
import { useJunkMailboxIds } from "./useJunkMailboxIds";
import { useSearchTokenContext } from "./useSearchTokenContext";
import { useSpamMatchCounts } from "./useSpamMatchCounts";

const NO_FOLDERS: readonly string[] = [];

export interface CollectionListData {
	/** Every message the listing holds; what a verb reads a row's placement off. */
	threads: RemitImapThreadMessageResponse[];
	/** What the list shows: one row per conversation, spam held out. */
	rows: ThreadRowData[];
	/** Which folders the rows come from, so a swipe knows where a row leaves. */
	reach: ListReach;
	/** The same rows for the results panel, which holds spam out itself. */
	searchResults: SearchResult[];
	spamOffer: SpamOffer | undefined;
	unreadCount: number | null;
	/** The free text as the reader typed it. */
	searchText: string;
	/** What narrows the list, or none. */
	listFilter: MessageListFilter | undefined;
	selectedCategory: string;
	activeFilters: ReadonlySet<string>;
	selectCategory: (id: string) => void;
	toggleFilter: (id: string) => void;
	clearFilters: () => void;
	pageCount: number;
	isLoading: boolean;
	isError: boolean;
	error: unknown;
	refetch: () => void;
	fetchNextPage: () => void;
	hasNextPage: boolean;
	isFetchingNextPage: boolean;
	isFetchNextPageError: boolean;
}

/**
 * A collection's list: its filters, its one listing request and the rows that
 * request answers with.
 *
 * The pane holds it rather than the list, because a phone unmounts the list
 * while a conversation is open. The filters and the loaded pages survive that,
 * and the pane's verbs act on the rows the reader sees — a search included,
 * whose hits no unsearched listing holds.
 */
export function useCollectionList(
	collection: ThreadCollection,
): CollectionListData {
	const { searchQuery, resultFolderIndex, onLeaveSearch } = useMailContext();
	const { mailboxesByName, accountsByName } = useSearchTokenContext();

	const [selectedCategory, selectCategory] = useState("all");
	const [activeFilters, setActiveFilters] = useState<ReadonlySet<string>>(
		new Set(),
	);

	const toggleFilter = useCallback((id: string) => {
		setActiveFilters((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}, []);

	const clearFilters = useCallback(() => {
		selectCategory("all");
		setActiveFilters(new Set());
	}, []);

	// The empty state's way out has to clear everything its headline names, or
	// it is a button that leaves the list exactly as narrowed as it found it.
	const clearNarrowing = useCallback(() => {
		clearFilters();
		onLeaveSearch();
	}, [clearFilters, onLeaveSearch]);

	const { freeText: sq, tokens: queryTokens } = useMemo(
		() =>
			parseSearchTokens(searchQuery.trim().toLowerCase(), {
				mailboxesByName,
				accountsByName,
			}),
		[searchQuery, mailboxesByName, accountsByName],
	);
	// The same free text in the reader's own casing. The request's copy is folded
	// to lowercase so equivalent searches share a cache entry; a sentence quoting
	// the query back to the reader must not be.
	const { freeText: searchText } = parseSearchTokens(searchQuery.trim(), {
		mailboxesByName,
		accountsByName,
	});

	// The chips and the tokens together, as query parameters: a category typed as
	// `category:personal` narrows the request exactly as the chip does.
	const { criteria, residual: residualTokens } = useMemo(
		() =>
			collectionCriteria(
				collection,
				{ category: selectedCategory, attributes: activeFilters },
				queryTokens,
			),
		[collection, selectedCategory, activeFilters, queryTokens],
	);
	const textCriteria = useMemo(
		() => (sq ? { ...criteria, query: sq } : criteria),
		[criteria, sq],
	);

	// One request, free text included. The text is a parameter like every other
	// criterion, so a search is this listing narrowed rather than a second query
	// beside it — which is what gives a search the same error state, the same
	// pagination and the same loading state as the unsearched list.
	const { threads, ...listing } = useCollectionThreads(
		collection,
		textCriteria,
	);
	// The server answers a mailbox's requests one at a time, and a search asks at
	// every pause in the typing. Counts wait for their rows, so text the reader
	// has typed past never queues any ahead of the search they are waiting for.
	const rowsAnswered = listing.pageCount > 0;

	// The unified inbox is the one collection the server widens: free text and the
	// Starred filter both reach every folder. A row then says which folder it is
	// from, and a search holds back what sits in Spam unless it names a folder.
	const isUnifiedInbox = "muted" in collection;
	const spansFolders = isUnifiedInbox && Boolean(sq || textCriteria.starred);
	const holdsSpamOut =
		isUnifiedInbox && sq.length > 0 && !textCriteria.mailboxId;

	const spamFolderIds = useJunkMailboxIds();
	const matches = useMemo<ThreadRowData[]>(
		() =>
			// What is left is what no parameter can carry: a second value for one
			// parameter, and a token the chips overruled.
			dedupeByThread(threads)
				.map((thread) => toThreadRowData(thread, spamFolderIds))
				.filter((row) => matchesSearchTokens(row, residualTokens))
				.map((row) => {
					if (!spansFolders || !row.mailboxId) return row;
					const { folder } = resolveResultFolder(resultFolderIndex, [
						row.mailboxId,
					]);
					return folder ? { ...row, folder } : row;
				}),
		[threads, residualTokens, spamFolderIds, spansFolders, resultFolderIndex],
	);
	const searchResults = useMemo(
		() => matches.map((row) => rowToSearchResult(row, resultFolderIndex)),
		[matches, resultFolderIndex],
	);

	// The offer states the server's count of every Spam folder, never the junk
	// share of the page. The page's own junk rows decide what is held out, and
	// where "Go to Spam" lands when no count ranks the folders.
	const junkIds = useMemo(
		() => (holdsSpamOut ? junkMailboxIds(resultFolderIndex) : NO_FOLDERS),
		[holdsSpamOut, resultFolderIndex],
	);
	const spamCriteria = useMemo(
		() => ({ ...textCriteria, ...collection }),
		[textCriteria, collection],
	);
	const spamCounts = useSpamMatchCounts({
		criteria: spamCriteria,
		junkMailboxIds: junkIds,
		enabled:
			rowsAnswered &&
			shouldRequestResultCount({
				hasSearchQuery: holdsSpamOut,
				freeText: sq,
				residualTokenCount: residualTokens.length,
			}),
	});
	const { rows, spamOffer } = useMemo(() => {
		if (!holdsSpamOut) return { rows: matches, spamOffer: undefined };
		const { spam } = partitionSpamResults(searchResults);
		const pageRowsByMailbox = new Map<string, number>();
		for (const { mailboxId } of spam) {
			if (!mailboxId) continue;
			pageRowsByMailbox.set(
				mailboxId,
				(pageRowsByMailbox.get(mailboxId) ?? 0) + 1,
			);
		}
		const spamIds = new Set(spam.map((result) => result.id));
		return {
			rows: matches.filter((row) => !spamIds.has(row.id)),
			spamOffer: spamOfferFromCounts(spamCounts, { pageRowsByMailbox }),
		};
	}, [holdsSpamOut, matches, searchResults, spamCounts]);

	// `null` while the count is in flight and when it cannot be had, and the
	// header then shows no number — never a page length dressed as a total.
	const unreadCount =
		useCollectionUnreadCount(collection, textCriteria, rowsAnswered) ?? null;

	// An empty list has to say how much was looked at, and the answer comes off
	// the request. Every chip, the free text and every carried token is a field
	// on the row, so the server answered each over the whole collection; only a
	// residual token saw the loaded pages.
	//
	// On Starred, `is:starred` is dropped: the token restates the collection
	// rather than narrowing it.
	const narrowingTokens = useMemo(
		() =>
			"starred" in collection
				? queryTokens.filter((token) => token.type !== "isStarred")
				: queryTokens,
		[collection, queryTokens],
	);
	const listFilter = listNarrowing({
		chips: { category: selectedCategory, attributes: activeFilters },
		tokens: narrowingTokens,
		reach: residualTokens.length > 0 ? "loaded-pages" : "whole-folder",
		onClear: clearNarrowing,
	});

	return {
		...listing,
		threads,
		rows,
		reach: listReach(collection, textCriteria),
		searchResults,
		spamOffer,
		unreadCount,
		searchText,
		listFilter,
		selectedCategory,
		activeFilters,
		selectCategory,
		toggleFilter,
		clearFilters,
	};
}
