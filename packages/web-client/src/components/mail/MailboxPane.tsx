/**
 * MailboxPane — compound component for the mailbox view.
 *
 * Encapsulates all state, hooks, and rendering for the /mail/$mailboxId view.
 * The list layout route mounts `<MailboxPane>` around the shell and passes the
 * sub-views into slots, with the reading pane as the `Outlet`:
 *
 *   <MailboxPane mailboxId={...} thread={useOpenThreadPath()}>
 *     <MailShell
 *       list={<MailboxPane.List />}
 *       reading={<Outlet />}
 *       intelligence={<MailboxPane.Intelligence />}
 *     />
 *   </MailboxPane>
 *
 * On phone, use `<MailboxPane.Phone />` instead of the slot sub-views.
 */
import {
	threadOperationsListThreadsQueryKey,
	threadOperationsSearchThreadsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	threadOperationsListThreads,
	threadOperationsSearchThreads,
} from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapThreadMessageResponse,
	ThreadOperationsSearchThreadsData,
} from "@remit/api-http-client/types.gen.ts";
import {
	formatErrorMessage,
	inboxFilterConfig,
	type MessageListFilter,
	NoThreadSelected,
	RefreshButton,
	type RescueCandidate,
	type ResultCount,
	type SearchResult,
} from "@remit/ui";
import { infiniteQueryOptions, useInfiniteQuery } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	useArchiveMailbox,
	useDraftsMailbox,
	useJunkMailbox,
	useTrashByAccount,
	useTrashMailbox,
} from "../../hooks/useArchiveMailbox";
import {
	useCurrentMailboxMessageCount,
	useCurrentMailboxName,
	useCurrentMailboxUnseenCount,
} from "../../hooks/useCurrentMailboxName";
import {
	type OnDeleteMessages,
	useDeleteMessages,
} from "../../hooks/useDeleteMessages";
import { useEmptyTrash } from "../../hooks/useEmptyTrash";
import type { EscalationSearchQuery } from "../../hooks/useEscalatedActions";
import { useIntelligenceData } from "../../hooks/useIntelligenceData";
import { useLayoutTier } from "../../hooks/useLayoutTier";
import { useMailboxAccount } from "../../hooks/useMailboxAccount";
import { useToggleReadFor } from "../../hooks/useMarkAsRead";
import { useMoveMessages } from "../../hooks/useMoveMessages";
import { useRefreshControl } from "../../hooks/useRefreshControl";
import { useRescueCandidates } from "../../hooks/useRescueCandidates";
import { useResultCount } from "../../hooks/useResultCount";
import { useSearchTokenContext } from "../../hooks/useSearchTokenContext";
import { type ShownSearch, useShownSearch } from "../../hooks/useShownSearch";
import { useSwipeNeighbours } from "../../hooks/useSwipeNeighbours";
import { useThreadActions } from "../../hooks/useThreadActions";
import { useThreadMessages } from "../../hooks/useThreadMessages";
import { useThreadRow } from "../../hooks/useThreadRow";
import { useToggleStar } from "../../hooks/useToggleStar";
import { useTriageContext, useTriageLayer } from "../../hooks/useTriageLayer";
import { useUpdateAddressFlags } from "../../hooks/useUpdateAddressFlags";
import type { ConversationTarget } from "../../lib/conversation-target";
import { dedupeThreadMessages } from "../../lib/dedupe-thread-messages";
import {
	filterReach,
	hasInboxFilter,
	type InboxFilterCriteria,
	inboxFilterParams,
	sameInboxFilter,
} from "../../lib/inbox-filters";
import { junkDestination } from "../../lib/junk-destination";
import { listNarrowing } from "../../lib/list-narrowing";
import { useMailContext } from "../../lib/mail-context";
import { useMailFreshness } from "../../lib/mail-freshness";
import { isRescueCandidate } from "../../lib/rescue-candidates";
import { recordRescueSentToJunk } from "../../lib/rescue-telemetry";
import { shouldRequestResultCount } from "../../lib/result-count";
import { normalizeSearchQuery } from "../../lib/search-query";
import { threadToSearchResult } from "../../lib/search-result";
import { parseSearchTokens } from "../../lib/search-tokens";
import { useTelemetry } from "../../lib/telemetry-context";
import {
	applyResidualTokens,
	threadSearchTokens,
} from "../../lib/thread-search-tokens";
import {
	type OpenThreadPath,
	type ReplyMode,
	replyToThread,
	useCloseThread,
	useGoToSection,
	useIsComposing,
	useIsReplying,
	useOpenCompose,
	useOpenReply,
	useOpenThread,
} from "../../routing";
import { useReplyWithText } from "../compose/reply-with-times";
import { ConversationView } from "./ConversationView";
import { DraftsView } from "./DraftsView";
import { EmptyTrashBar } from "./EmptyTrashBar";
import { IntelligenceDrawer } from "./IntelligenceDrawer";
import { MailViewChrome } from "./MailViewChrome";
import { MessageList, type MessageListCommands } from "./MessageList";
import { MessageToolbar } from "./MessageToolbar";
import { PullToRefresh } from "./PullToRefresh";
import { SpamRescue } from "./SpamRescue";

/* ------------------------------------------------------------------ */
/* Context                                                              */
/* ------------------------------------------------------------------ */

interface MailboxPaneContextValue {
	mailboxId: string;
	/** The row the reader pointed at, which is the one the list highlights. */
	selectedMessageId: string | undefined;
	selectedThread: RemitImapThreadMessageResponse | undefined;
	/** The conversation the pane shows, or none when the address names no thread. */
	conversation: ConversationTarget | undefined;
	/** Opens a conversation in this folder's reading pane. */
	onOpenThread: ReturnType<typeof useOpenThread>;
	threads: RemitImapThreadMessageResponse[];
	isLoading: boolean;
	isError: boolean;
	error: unknown;
	mailboxAccountId: string | undefined;
	mailboxAccountLoading: boolean;
	mailboxName: string | null;
	/** The mailbox's unseen total, or null until it resolves — never a page length. */
	unreadCount: number | null;
	isDraftsMailbox: boolean;
	// Rescue-from-Spam: true on the account's Junk/Spam folder, with the
	// suspected-safe messages `useRescueCandidates` fetched. Drives the rescue
	// banner + flow above the spam list.
	isSpamFolder: boolean;
	rescueCandidates: RescueCandidate[];
	// Inbox filter (category + Unread/Flagged/Attachment). The chips are search
	// parameters: the server returns the filtered page, so `threads` is the
	// answer to the active predicate over the whole mailbox rather than a
	// narrowed copy of the loaded window (#306).
	filterCategory: string;
	filterAttributes: ReadonlySet<string>;
	onSelectFilterCategory: (id: string) => void;
	onToggleFilterAttribute: (id: string) => void;
	onClearFilters: () => void;
	/**
	 * What narrows the list as the empty state renders it — the narrowing named,
	 * the way out of it, and how much of the mailbox the request reached.
	 * Undefined when nothing narrows the list.
	 */
	listFilter: MessageListFilter | undefined;
	/** The search the rows answer, and how it relates to the text in the field. */
	shownSearch: ShownSearch;
	/**
	 * The free text the empty state names. The typed tokens narrow the list too,
	 * but `listFilter` already names them, and a headline saying the same
	 * narrowing twice reads as two.
	 */
	listSearchText: string | undefined;
	/**
	 * Deselects the open message when it's the one a mutation just removed
	 * from this mailbox's list — wired into every mutation that can take the
	 * open message out of view (delete, move, report-spam/undo), so the
	 * reading pane and intelligence panel never keep rendering a message
	 * that's left the list they're watching.
	 */
	handleDeselectIfRemoved: (removedIds: string[]) => void;
	/**
	 * The active search predicate — undefined when not searching. Threaded
	 * down so the mobile list can re-issue the identical filter while paging
	 * past what's loaded (escalated select-all, issue #92); the display string
	 * on `searchQuery`/`useMailContext` only carries what's shown in the
	 * header, not enough to reproduce the query server-side.
	 */
	searchPredicate: EscalationSearchQuery | undefined;
	/** The server's count of the whole match set, for the result header. */
	resultCount: ResultCount;
	// List actions
	onDeleteMessages: OnDeleteMessages;
	onMoveMessages: ReturnType<typeof useMoveMessages>["moveMessages"];
	isDeleting: boolean;
	isMoving: boolean;
	onLoadMore: () => void;
	hasMore: boolean;
	isLoadingMore: boolean;
	pageCount: number;
	/** The next page failed. The rows already loaded stand. */
	loadMoreFailed: boolean;
	onTriageContextChange: (ctx: {
		focusedMessageId: string | undefined;
		selectedIds: string[];
		hasList: boolean;
	}) => void;
	/** Where the list publishes the commands the keyboard layer drives. */
	listCommandsRef: RefObject<MessageListCommands | null>;
	onRetry: () => void;
	// Toolbar / reading pane actions
	/**
	 * Answer the open conversation. Absent when none is open, which is what the
	 * toolbar turns into its own explanation.
	 */
	onReply: ((mode: ReplyMode) => void) | undefined;
	onToolbarDelete: () => void;
	onToolbarStar: () => void;
	/** Whether the open message is starred, as the conversation reports it. */
	isStarred: boolean | undefined;
	onToolbarMove: (destMailboxId: string) => void;
	// Phone actions
	onBack: () => void;
}

/** The server's own default page size (`DEFAULT_THREADS_PAGE_SIZE`), sent so the
 *  filtered path pages like the unfiltered one. */
const THREADS_PAGE_SIZE = 50;

const MailboxPaneCtx = createContext<MailboxPaneContextValue | null>(null);

function useMailboxPane(): MailboxPaneContextValue {
	const ctx = useContext(MailboxPaneCtx);
	if (!ctx) throw new Error("MailboxPane.* must be used inside <MailboxPane>");
	return ctx;
}

/** One folder's listing, narrowed on the server when there is a search. */
const folderListing = (
	mailboxId: string,
	search: ThreadOperationsSearchThreadsData["query"],
) =>
	infiniteQueryOptions({
		// One predicate, one query key, so the key and the branch below cannot
		// diverge.
		queryKey: search
			? threadOperationsSearchThreadsQueryKey({
					path: { mailboxId },
					query: search,
				})
			: threadOperationsListThreadsQueryKey({
					path: { mailboxId },
					query: { order: "desc" },
				}),
		queryFn: async ({ pageParam }) => {
			if (search) {
				const { data } = await threadOperationsSearchThreads({
					path: { mailboxId },
					query: { ...search, continuationToken: pageParam },
					throwOnError: true,
				});
				return data;
			}
			const { data } = await threadOperationsListThreads({
				path: { mailboxId },
				query: { order: "desc", continuationToken: pageParam },
				throwOnError: true,
			});
			return data;
		},
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (lastPage) => lastPage.continuationToken,
	});

/* ------------------------------------------------------------------ */
/* Provider                                                             */
/* ------------------------------------------------------------------ */

interface MailboxPaneProps {
	mailboxId: string;
	/** The open conversation, as the address states it. */
	thread: OpenThreadPath | undefined;
	children: ReactNode;
}

function MailboxPaneProvider({
	mailboxId,
	thread,
	children,
}: MailboxPaneProps) {
	const openThread = useOpenThread();
	const closeThread = useCloseThread();
	const goToSection = useGoToSection();
	const threadId = thread?.threadId;
	const pointedAtMessageId = thread?.messageId;
	const telemetry = useTelemetry();
	const {
		accounts,
		searchQuery,
		onToggleIntelligence,
		onOpenIntelligence,
		onLeaveSearch,
	} = useMailContext();
	const tokenContext = useSearchTokenContext();

	const normalizedSearchQuery = normalizeSearchQuery(searchQuery);

	const [filterCategory, setFilterCategory] = useState("all");
	const [filterAttributes, setFilterAttributes] = useState<ReadonlySet<string>>(
		new Set(),
	);
	const filterCriteria: InboxFilterCriteria = useMemo(
		() => ({ category: filterCategory, attributes: filterAttributes }),
		[filterCategory, filterAttributes],
	);
	const filterParams = useMemo(
		() => inboxFilterParams(filterCriteria),
		[filterCriteria],
	);

	const requestFor = (query: string) => {
		const normalizedQuery = normalizeSearchQuery(query);
		const hasSearchQuery = normalizedQuery.length > 0;
		// Filter tokens narrow this literal search to the params
		// `threadOperationsSearchThreads` supports (`from`, `subject`, `category`,
		// `unread`, `starred`, `attachments`). What the endpoint has no parameter for
		// — `before:`/`after:`/`account:`, and any second value for a parameter that
		// takes one — comes back as residue and is applied over the returned rows
		// below, because a token neither sent nor applied silently widens the result
		// to mail the user asked to exclude. `in:` never reaches here at all: this
		// view is scoped to one mailbox by its route, so `useSearchTokenContext` does
		// not resolve the term and it stays free text.
		const { freeText, tokens: searchTokens } = parseSearchTokens(
			normalizedQuery,
			tokenContext,
		);
		// The chips are spread last: where a chip and a token set the same parameter
		// the visible control decides, and the token drops to the residue.
		const { params: tokenParams, residual: residualTokens } =
			threadSearchTokens(searchTokens, filterParams);
		// What the list is asking about, with nothing about paging in it. The count
		// is a property of the criteria alone, so it keys on this and a page fetch
		// can never trigger one.
		const searchCriteria = {
			order: "desc" as const,
			...(freeText ? { query: freeText } : {}),
			...tokenParams,
			...filterParams,
		};
		const searchThreadsQuery = {
			...searchCriteria,
			// Explicit: an unspecified limit clamps to THREAD_SEARCH_MAX_LIMIT (500),
			// so switching paths without it multiplies the page size by ten.
			limit: THREADS_PAGE_SIZE,
		};
		return {
			hasSearchQuery,
			freeText,
			searchTokens,
			residualTokens,
			searchCriteria,
			searchThreadsQuery,
			// The same free text in the reader's own casing. The request's copy is
			// folded to lowercase so equivalent searches share a cache entry; a
			// sentence quoting the query back to the reader must not be.
			typedFreeText: parseSearchTokens(query.trim(), tokenContext).freeText,
			// The chips are query parameters, not a browser-side pass over the loaded
			// pages: a category whose mail sits below the newest page is why the
			// filter showed an empty inbox at all (#306). `listThreads` takes no
			// filters, so any active chip routes the listing through `searchThreads`.
			listing: folderListing(
				mailboxId,
				hasSearchQuery || hasInboxFilter(filterCriteria)
					? searchThreadsQuery
					: undefined,
			),
		};
	};

	const asking = requestFor(searchQuery);
	const asked = useInfiniteQuery({
		...asking.listing,
		// Previous rows while another folder's first page is in flight, but only
		// under the filter that fetched them — a chip change restarts the list on
		// the skeleton rather than showing the old predicate's mail under the new
		// chip for one round trip. What a search keeps is `useShownSearch`'s call.
		placeholderData: (previousData, previousQuery) =>
			sameInboxFilter(previousQuery?.queryKey, asking.searchThreadsQuery)
				? previousData
				: undefined,
	});
	const shownSearch = useShownSearch(
		(asked.data !== undefined && !asked.isPlaceholderData) || asked.isError,
	);
	const {
		hasSearchQuery,
		freeText,
		searchTokens,
		residualTokens,
		searchCriteria,
		searchThreadsQuery,
		typedFreeText,
		listing,
	} = requestFor(shownSearch.query);

	// Only `asked` asks. This reads the answer that is already there.
	const kept = useInfiniteQuery({ ...listing, enabled: false });
	const isKept = shownSearch.query !== searchQuery;
	const isWaiting =
		shownSearch.answer === "waiting" || (isKept && kept.isPending);
	const {
		data: listedData,
		isLoading: isListingLoading,
		isPlaceholderData,
		isError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	} = isKept ? kept : asked;
	const threadsData = isWaiting ? undefined : listedData;
	const isLoading = isListingLoading || isWaiting;

	const resultCount = useResultCount({
		mailboxId,
		criteria: searchCriteria,
		// After the rows, as in `useCollectionList`.
		enabled:
			threadsData !== undefined &&
			!isPlaceholderData &&
			shouldRequestResultCount({
				hasSearchQuery,
				freeText,
				residualTokenCount: residualTokens.length,
			}),
	});

	const { accountId: mailboxAccountId, isLoading: mailboxAccountLoading } =
		useMailboxAccount(mailboxId);
	const mailboxName = useCurrentMailboxName({ accounts });

	const threads = applyResidualTokens(
		dedupeThreadMessages(
			threadsData?.pages.flatMap((page) => page.items ?? []) ?? [],
		),
		residualTokens,
		mailboxAccountId,
	);

	const onSelectFilterCategory = useCallback((id: string) => {
		setFilterCategory(id);
	}, []);
	const onToggleFilterAttribute = useCallback((id: string) => {
		setFilterAttributes((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}, []);
	const onClearFilters = useCallback(() => {
		setFilterCategory("all");
		setFilterAttributes(new Set());
	}, []);

	// The empty state has to say how much was read, and the reach comes off the
	// request rather than the call site: the day a chip is answered over a window
	// instead of the whole mailbox, the sentence changes with it.
	const listFilter: MessageListFilter | undefined = listNarrowing({
		chips: filterCriteria,
		tokens: searchTokens,
		reach:
			residualTokens.length > 0
				? "loaded-pages"
				: filterReach(searchThreadsQuery),
		onClearFilters,
		onLeaveSearch,
	});

	// The row this folder itself lists, preferred because a mutation patches it in
	// place. A thread the loaded pages do not hold — a chip that paged it out, a
	// cross-folder hit, a cold address — is in no listing here and answers for
	// itself, which is what the snapshot and the URL's spare thread id used to
	// stand in for.
	const listedThread = threadId
		? (threads.find((t) => t.messageId === pointedAtMessageId) ??
			threads.find((t) => t.threadId === threadId))
		: undefined;
	const ownRow = useThreadRow(threadId, pointedAtMessageId);
	const selectedThread = listedThread ?? ownRow;

	const selectedMessageId = pointedAtMessageId ?? selectedThread?.messageId;

	const conversation = useMemo<ConversationTarget | undefined>(() => {
		if (!threadId) return undefined;
		return {
			threadId,
			mailboxId: selectedThread?.mailboxId ?? mailboxId,
			subject: selectedThread?.subject,
			messageId: selectedMessageId,
			row: selectedThread,
		};
	}, [threadId, selectedThread, selectedMessageId, mailboxId]);

	// Esc unwinds one step at a time: an active selection first (handled by the
	// triage layer), then the open thread — which is a navigation up to the list,
	// so nothing is left mounted below it.

	const handleDeselectIfRemoved = useCallback(
		(removedIds: string[]) => {
			if (!selectedMessageId) return;
			if (!removedIds.includes(selectedMessageId)) return;
			closeThread();
		},
		[selectedMessageId, closeThread],
	);

	const { deleteMessages: handleDeleteMessages, isPending: isDeleting } =
		useDeleteMessages({
			mailboxId,
			onAfterOptimisticRemove: handleDeselectIfRemoved,
		});

	const { moveMessages: handleMoveMessages, isPending: isMoving } =
		useMoveMessages({
			mailboxId,
			onAfterOptimisticRemove: handleDeselectIfRemoved,
		});

	const triage = useTriageContext();
	const {
		listCommandsRef,
		onTriageContextChange: handleTriageContextChange,
		focusedMessageId: triageFocusedId,
		selectedIds: triageSelectedIds,
	} = triage;

	const focusedThread =
		threads.find((t) => t.messageId === triageFocusedId) ?? selectedThread;

	// The mailbox's own unseen total. A count over the loaded pages undercounts
	// every mailbox larger than one page and creeps upward as the user scrolls,
	// so there is no fallback: until the mailbox resolves there is no number.
	const unreadCount = useCurrentMailboxUnseenCount();

	const toolbarActions = useThreadActions({
		thread: selectedThread,
		isOpen: true,
		mailboxId,
		accountId: mailboxAccountId,
		onAfterOptimisticRemove: handleDeselectIfRemoved,
	});

	const { draftsMailboxId } = useDraftsMailbox(mailboxAccountId);
	const isDraftsMailbox =
		draftsMailboxId !== undefined && draftsMailboxId === mailboxId;

	const { archiveMailboxId } = useArchiveMailbox(mailboxAccountId);

	const getThreadMessages = useThreadMessages();

	const openReply = useOpenReply();

	// The toolbar answers the conversation on screen; the keyboard answers the
	// row the cursor is on, which may be one the address has not opened yet. Both
	// are one navigation, because the mode and the message it answers are
	// segments of the same address.
	const replyToOpenThread = useMemo(
		() => replyToThread(openReply, threadId, selectedMessageId),
		[openReply, threadId, selectedMessageId],
	);

	const replyToFocusedThread = useMemo(() => {
		if (!focusedThread) return undefined;
		return (mode: ReplyMode) =>
			openReply({
				threadId: focusedThread.threadId,
				messageId: focusedThread.messageId,
				mode,
			});
	}, [openReply, focusedThread]);

	const isComposing = useIsComposing();
	const isReplying = useIsReplying();
	const openCompose = useOpenCompose();

	const messageIdsForFocusedThread = useCallback(
		(thread: typeof focusedThread): string[] => {
			if (!thread) return [];
			return getThreadMessages(thread).map((message) => message.messageId);
		},
		[getThreadMessages],
	);

	const { toggleStar: focusedToggleStar } = useToggleStar({
		threadId: focusedThread?.threadId ?? "",
		mailboxId,
	});

	const { toggleReadFor: triageToggleReadFor } = useToggleReadFor({
		mailboxId,
	});

	const { junkMailboxId } = useJunkMailbox(mailboxAccountId);
	const isSpamFolder = junkMailboxId != null && junkMailboxId === mailboxId;
	const junkDestinationId = junkDestination(junkMailboxId, mailboxId);
	const { candidates: rescueCandidates } = useRescueCandidates(
		isSpamFolder ? junkMailboxId : undefined,
	);
	const { moveMessages: triageMove } = useMoveMessages({
		mailboxId,
		threadId: focusedThread?.threadId,
		onAfterOptimisticRemove: handleDeselectIfRemoved,
	});
	const { deleteMessages: triageDelete } = useDeleteMessages({
		mailboxId,
		threadId: focusedThread?.threadId,
		onAfterOptimisticRemove: handleDeselectIfRemoved,
	});

	const { addressId: focusedAddressId, address: focusedAddress } =
		useIntelligenceData(focusedThread);
	const { updateFlags: updateFocusedSenderFlags } = useUpdateAddressFlags({
		addressId: focusedAddressId,
		senderEmail: focusedThread?.fromEmail ?? undefined,
	});

	const triageReply = useCallback(
		() => replyToFocusedThread?.("reply"),
		[replyToFocusedThread],
	);
	const triageReplyAll = useCallback(
		() => replyToFocusedThread?.("reply-all"),
		[replyToFocusedThread],
	);
	const triageForward = useCallback(
		() => replyToFocusedThread?.("forward"),
		[replyToFocusedThread],
	);

	const triageTargetMessageIds = useCallback(
		(): string[] => messageIdsForFocusedThread(focusedThread),
		[messageIdsForFocusedThread, focusedThread],
	);

	// Every verb the list can take, it takes: over a selection it opens the
	// wizard, which is where a bulk action is reviewed before it reaches the mail
	// server (#477 1.4, #508). What falls through is aimed at the bare cursor, or
	// at the reading pane when no list is mounted — one message, not a bulk
	// action, and the pane acts on it directly.
	const triageDeleteAction = useCallback(() => {
		if (listCommandsRef.current?.requestVerb("delete")) return;
		if (!focusedThread) return;
		const owner = focusedThread.accountId ?? mailboxAccountId;
		if (!owner) throw new Error("Missing original message account");
		triageDelete(
			getThreadMessages(focusedThread).map((message) => ({
				id: message.messageId,
				mailboxId: message.mailboxId,
				accountId: message.accountId ?? owner,
			})),
		);
	}, [
		listCommandsRef,
		focusedThread,
		getThreadMessages,
		triageDelete,
		mailboxAccountId,
	]);

	const triageMarkJunk = useCallback(() => {
		if (listCommandsRef.current?.requestVerb("junk")) return;
		if (!junkDestinationId) return;
		if (!focusedThread) return;
		const messages = getThreadMessages(focusedThread);
		recordRescueSentToJunk(telemetry, {
			count: messages.length,
			senderTrust: focusedThread.senderTrust ?? "unknown",
			wasRescuable: isRescueCandidate(focusedThread),
		});
		triageMove(
			messages.map((message) => ({
				id: message.messageId,
				mailboxId: message.mailboxId,
			})),
			junkDestinationId,
		);
	}, [
		listCommandsRef,
		junkDestinationId,
		getThreadMessages,
		triageMove,
		telemetry,
		focusedThread,
	]);

	// Star is the one verb that acts on a selection from here. It is not on the
	// selection bar and not one of the five the wizard walks: it sets a flag on
	// mail that is already in front of the user and unsets it the same way, so
	// there is nothing for a review screen to name and nothing to undo.
	const triageStar = useCallback(() => {
		if (triageSelectedIds.length > 0) {
			const nextStarred = !(focusedThread?.hasStars ?? false);
			const selected = new Set(triageSelectedIds);
			for (const thread of threads) {
				if (selected.has(thread.messageId) && thread.hasStars !== nextStarred) {
					focusedToggleStar(thread.messageId, thread.hasStars);
				}
			}
			return;
		}
		if (!focusedThread) return;
		focusedToggleStar(focusedThread.messageId, focusedThread.hasStars);
	}, [triageSelectedIds, threads, focusedThread, focusedToggleStar]);

	const triageToggleRead = useCallback(() => {
		if (listCommandsRef.current?.requestVerb("markRead")) return;
		const ids = triageTargetMessageIds();
		if (ids.length === 0) return;
		const nextRead = !(focusedThread?.isRead ?? false);
		triageToggleReadFor(ids, nextRead);
	}, [
		listCommandsRef,
		triageTargetMessageIds,
		focusedThread,
		triageToggleReadFor,
	]);

	const triageMute = useCallback(() => {
		if (!focusedAddressId) return;
		const next = !(focusedAddress?.flags?.muted?.value === true);
		updateFocusedSenderFlags({ muted: { value: next } });
	}, [focusedAddressId, focusedAddress, updateFocusedSenderFlags]);

	const triageVip = useCallback(() => {
		if (!focusedAddressId) return;
		const next = !(focusedAddress?.flags?.vip?.value === true);
		updateFocusedSenderFlags({ vip: { value: next } });
	}, [focusedAddressId, focusedAddress, updateFocusedSenderFlags]);

	const mailboxType = isDraftsMailbox
		? "drafts"
		: archiveMailboxId === mailboxId
			? "archive"
			: junkMailboxId === mailboxId
				? "junk"
				: "inbox";

	const prevNormalizedSearchRef = useRef("");
	useEffect(() => {
		const prev = prevNormalizedSearchRef.current;
		prevNormalizedSearchRef.current = normalizedSearchQuery;
		if (normalizedSearchQuery.length > 0 && prev.length === 0) {
			telemetry.recordEvent("search.submitted", { mailboxType });
		}
	}, [normalizedSearchQuery, mailboxType, telemetry]);

	const { goBack } = useTriageLayer({
		context: triage,
		selectedMessageId,
		// The list stays mounted under both writing surfaces, so the triage keys
		// would otherwise fire at the message behind whatever is being typed — or
		// answer a row the cursor moved to while a reply was open.
		enabled: !isComposing && !isReplying,
		hasOpenThread: threadId !== undefined,
		onClose: closeThread,
		handlers: {
			reply: triageReply,
			replyAll: triageReplyAll,
			forward: triageForward,
			delete: triageDeleteAction,
			toggleStar: triageStar,
			toggleRead: triageToggleRead,
			muteSender: triageMute,
			// Blocking a sender lives in the intelligence panel.
			blockSender: selectedThread ? onOpenIntelligence : undefined,
			vipSender: triageVip,
			markJunk: triageMarkJunk,
			toggleIntelligence: selectedThread ? onToggleIntelligence : undefined,
			compose: openCompose,
			goInbox: () => goToSection("inbox"),
			goSent: () => goToSection("inbox"),
			goFlagged: () => goToSection("flagged"),
			goSettings: () => goToSection("settings"),
		},
	});

	const ctx: MailboxPaneContextValue = {
		mailboxId,
		selectedMessageId,
		selectedThread,
		conversation,
		onOpenThread: openThread,
		threads,
		isLoading,
		isError: isError && !isFetchNextPageError && !isWaiting,
		error,
		mailboxAccountId,
		mailboxAccountLoading,
		mailboxName,
		unreadCount,
		isDraftsMailbox,
		isSpamFolder,
		rescueCandidates,
		filterCategory,
		filterAttributes,
		onSelectFilterCategory,
		onToggleFilterAttribute,
		onClearFilters,
		listFilter,
		shownSearch,
		listSearchText: typedFreeText || undefined,
		handleDeselectIfRemoved,
		// Escalation ("select all N matching") re-issues this predicate server-side
		// and acts on every match, so it is only offered when the predicate IS the
		// search: a residual token narrows the rows on screen but not the request,
		// and a bulk delete over the broader set would reach mail the search
		// excluded. The same goes for a search the reader has typed past.
		searchPredicate:
			hasSearchQuery &&
			residualTokens.length === 0 &&
			shownSearch.answer === "answered"
				? searchThreadsQuery
				: undefined,
		resultCount,
		onDeleteMessages: handleDeleteMessages,
		onMoveMessages: handleMoveMessages,
		isDeleting,
		isMoving,
		onLoadMore: fetchNextPage,
		hasMore: hasNextPage && !isWaiting,
		isLoadingMore: isFetchingNextPage,
		loadMoreFailed: isFetchNextPageError,
		pageCount: threadsData?.pages.length ?? 0,
		onTriageContextChange: handleTriageContextChange,
		listCommandsRef,
		onRetry: () => refetch(),
		onReply: replyToOpenThread,
		onToolbarDelete: toolbarActions.deleteThread,
		onToolbarStar: toolbarActions.toggleStar,
		isStarred: toolbarActions.isStarred,
		onToolbarMove: toolbarActions.moveThread,
		onBack: goBack,
	};

	return (
		<MailboxPaneCtx.Provider value={ctx}>{children}</MailboxPaneCtx.Provider>
	);
}

/* ------------------------------------------------------------------ */
/* Sub-views                                                            */
/* ------------------------------------------------------------------ */

/**
 * List pane: MessageList or DraftsView.
 */
function MailboxList({
	returnTo,
}: {
	returnTo?: RefObject<string | undefined>;
}) {
	const {
		mailboxId,
		selectedMessageId,
		threads,
		isLoading,
		isError,
		error,
		onDeleteMessages,
		onMoveMessages,
		isDeleting,
		isMoving,
		onLoadMore,
		hasMore,
		isLoadingMore,
		loadMoreFailed,
		mailboxAccountId,
		mailboxName,
		unreadCount,
		isDraftsMailbox,
		isSpamFolder,
		rescueCandidates,
		onTriageContextChange,
		listCommandsRef,
		onRetry,
		filterCategory,
		filterAttributes,
		onSelectFilterCategory,
		onToggleFilterAttribute,
		onClearFilters,
		listFilter,
		shownSearch,
		listSearchText,
		searchPredicate,
		resultCount,
	} = useMailboxPane();
	const { searchInput, resultFolderIndex } = useMailContext();
	const stale = shownSearch.answer === "kept";
	const tier = useLayoutTier();
	const openThread = useOpenThread();

	const listTitle = mailboxName ?? "Inbox";
	const preset = useMemo(() => inboxFilterConfig(), []);
	const searchFailure = isError
		? { message: formatErrorMessage(error), onRetry }
		: undefined;

	// Empty Trash, on the same test the Spam rescue strip uses: the open mailbox
	// is the one this account appoints to the role. Whether it may be emptied is
	// never decided here — the press goes to the server and the 409 answers it.
	const { trashMailboxId } = useTrashMailbox(mailboxAccountId);
	const trashMessageCount = useCurrentMailboxMessageCount();
	const { trashByAccount } = useTrashByAccount();
	const emptyTrash = useEmptyTrash({
		accountId: mailboxAccountId,
		mailboxId,
	});
	const isTrashFolder = trashMailboxId != null && trashMailboxId === mailboxId;

	// The account owning this folder — undefined for the instant before
	// `useMailboxAccount` resolves it, which simply means there is nothing to
	// refresh yet.
	const refreshAccountIds = useMemo(
		() => (mailboxAccountId ? [mailboxAccountId] : []),
		[mailboxAccountId],
	);
	const { hasNewMail } = useMailFreshness();
	const {
		state: refreshState,
		errorMessage: refreshError,
		refresh: onRefreshMailbox,
	} = useRefreshControl(refreshAccountIds, { reload: onRetry });
	// Memoized: this element is a dep of `MailListHeader`'s own `chrome` memo
	// (via the `refreshControl` prop), so a fresh element identity every render
	// would defeat that memo and re-render every chrome consumer with it.
	const refreshControl = useMemo(
		() => (
			<RefreshButton
				state={refreshState}
				onRefresh={onRefreshMailbox}
				label={`Refresh ${listTitle}`}
				errorMessage={refreshError}
				hasUpdate={hasNewMail(refreshAccountIds)}
			/>
		),
		[
			refreshState,
			onRefreshMailbox,
			listTitle,
			refreshError,
			hasNewMail,
			refreshAccountIds,
		],
	);

	const searchResults = useMemo(
		() =>
			threads.map((thread) => threadToSearchResult(thread, resultFolderIndex)),
		[threads, resultFolderIndex],
	);
	// The results panel; each result carries the thread it belongs to.
	const handleSelectSearchResult = useCallback(
		(result: SearchResult) => {
			const threadId =
				result.threadId ??
				threads.find((thread) => thread.messageId === result.id)?.threadId;
			if (!threadId) return;
			// The search is scoped to this mailbox, so a result's own mailbox is
			// normally this one; keep reading it off the result so a row can never
			// open under a mailbox it does not belong to.
			openThread(
				{ threadId, messageId: result.id },
				{ mailboxId: result.mailboxId ?? mailboxId, query: searchInput },
			);
		},
		[mailboxId, openThread, searchInput, threads],
	);

	// Drafts keep their own dedicated view (and header); they don't carry the
	// inbox category/attribute filter.
	if (isDraftsMailbox && mailboxAccountId) {
		const drafts = (
			<DraftsView
				accountId={mailboxAccountId}
				selectedMessageId={selectedMessageId}
				imapThreads={threads}
				isLoading={isLoading}
				stale={stale}
				title={mailboxName ?? "Drafts"}
				unreadCount={unreadCount ?? undefined}
			/>
		);
		return tier === "phone" ? (
			<PullToRefresh accountId={mailboxAccountId}>{drafts}</PullToRefresh>
		) : (
			drafts
		);
	}

	const messageList = (
		<MessageList
			mailboxId={mailboxId}
			threads={threads}
			selectedMessageId={selectedMessageId}
			returnTo={returnTo}
			isLoading={isLoading}
			stale={stale}
			isError={isError}
			error={error}
			onRetry={onRetry}
			searchQuery={shownSearch.query}
			searchPredicate={searchPredicate}
			resultCount={resultCount}
			onDeleteMessages={onDeleteMessages}
			onMoveMessages={onMoveMessages}
			isDeleting={isDeleting}
			isMoving={isMoving}
			onLoadMore={onLoadMore}
			hasMore={hasMore}
			isLoadingMore={isLoadingMore}
			loadMoreFailed={loadMoreFailed}
			accountId={mailboxAccountId}
			listTitle={listTitle}
			listFilter={listFilter}
			listSearchText={listSearchText}
			listScopeLabel={listTitle}
			hideHeader
			onTriageContextChange={onTriageContextChange}
			commandsRef={listCommandsRef}
		/>
	);

	const listBody =
		tier === "phone" ? (
			<PullToRefresh accountId={mailboxAccountId}>{messageList}</PullToRefresh>
		) : (
			messageList
		);

	return (
		<MailViewChrome
			title={listTitle}
			unreadCount={unreadCount}
			preset={preset}
			selectedCategory={filterCategory}
			activeFilters={filterAttributes}
			onSelectCategory={onSelectFilterCategory}
			onToggleFilter={onToggleFilterAttribute}
			onClearFilters={onClearFilters}
			shownSearch={shownSearch}
			searchResults={searchResults}
			searchLoading={isLoading}
			searchFailure={searchFailure}
			onSelectSearchResult={handleSelectSearchResult}
			// A committed mailbox search renders in the body's own `MessageList`
			// (its threads filter to the results), so the multi-select toolbar and
			// the "Select all N matching" escalation are reachable on desktop (#212).
			// The typing/uncommitted state still shows the results panel.
			searchResultsInBody
			refreshControl={refreshControl}
		>
			{/* The banners sit beside the list, never around it: they arrive after it,
			    and a list that changes parent is rebuilt under the reader's click. */}
			<div className="relative flex h-full min-h-0 flex-col">
				{isTrashFolder && (
					<EmptyTrashBar
						key={mailboxId}
						messageCount={trashMessageCount}
						isEmptying={emptyTrash.isEmptying}
						refusalReason={emptyTrash.refusal?.reason}
						trashFolderLabel={mailboxName ?? undefined}
						staleFolderLabel={
							mailboxAccountId
								? trashByAccount.get(mailboxAccountId)?.staleFolderPath
								: undefined
						}
						onEmpty={emptyTrash.emptyTrash}
						onRepair={emptyTrash.repair}
					/>
				)}
				{isSpamFolder && rescueCandidates.length > 0 && mailboxAccountId && (
					<SpamRescue
						accountId={mailboxAccountId}
						currentMailboxId={mailboxId}
						candidates={rescueCandidates}
						onMove={(ids, destinationMailboxId) =>
							onMoveMessages(
								ids.map((id) => ({ id, mailboxId })),
								destinationMailboxId,
							)
						}
					/>
				)}
				<div className="min-h-0 flex-1">{listBody}</div>
			</div>
		</MailViewChrome>
	);
}

/** The open message beside the list, on desktop. */
function MailboxReading() {
	const {
		mailboxId,
		mailboxAccountId,
		mailboxAccountLoading,
		conversation,
		onReply,
		onToolbarDelete,
		onToolbarStar,
		isStarred,
		onToolbarMove,
	} = useMailboxPane();
	const hasThread = Boolean(conversation);
	const { intelligenceOpen, onToggleIntelligence, onOpenIntelligence } =
		useMailContext();

	const detailPane = conversation ? (
		<ConversationView
			threadId={conversation.threadId}
			mailboxId={conversation.mailboxId}
			subject={conversation.subject}
			selectedMessageId={conversation.messageId}
			spamRow={conversation.row}
			onOpenIntelligence={onOpenIntelligence}
			listOnScreen
		/>
	) : (
		<NoThreadSelected />
	);

	return (
		<section className="flex h-full w-full min-w-0 flex-col">
			<MessageToolbar
				hasThread={hasThread}
				messageId={conversation?.messageId}
				intelligenceOpen={hasThread && intelligenceOpen}
				canToggleIntelligence={hasThread}
				onToggleIntelligence={onToggleIntelligence}
				onReply={onReply ? () => onReply("reply") : undefined}
				onReplyAll={onReply ? () => onReply("reply-all") : undefined}
				onForward={onReply ? () => onReply("forward") : undefined}
				onDelete={hasThread ? onToolbarDelete : undefined}
				onToggleStar={hasThread ? onToolbarStar : undefined}
				isStarred={isStarred}
				moveContext={
					hasThread && mailboxAccountId
						? {
								accountId: mailboxAccountId,
								currentMailboxId: mailboxId,
								onMove: onToolbarMove,
							}
						: undefined
				}
				moveContextLoading={mailboxAccountLoading}
			/>
			<div className="min-h-0 flex-1 overflow-hidden">{detailPane}</div>
		</section>
	);
}

/** The intelligence panel over whichever pane has the message. */
function MailboxIntelligence() {
	const replyWithText = useReplyWithText();
	const {
		mailboxAccountId,
		conversation,
		selectedThread,
		handleDeselectIfRemoved,
		onOpenThread,
	} = useMailboxPane();
	const { intelligenceOpen, onToggleIntelligence } = useMailContext();

	return (
		<IntelligenceDrawer
			isOpen={intelligenceOpen && conversation !== undefined}
			onClose={onToggleIntelligence}
			thread={selectedThread}
			accountId={mailboxAccountId}
			onAfterOptimisticRemove={handleDeselectIfRemoved}
			onReplyWithText={replyWithText}
			onOpenThread={onOpenThread}
		/>
	);
}

/**
 * Phone view: ConversationView (when a thread is open) or MessageList.
 * Use this on phones instead of the slot sub-views.
 */
function MailboxPhone() {
	const {
		conversation,
		onOpenThread,
		onBack,
		threads,
		pageCount,
		hasMore,
		isLoadingMore,
		loadMoreFailed,
		onLoadMore,
	} = useMailboxPane();
	const { onToggleIntelligence } = useMailContext();
	const { next, previous, pastLast, returnTo } = useSwipeNeighbours(
		{
			rows: threads,
			pageCount,
			hasMore,
			isLoadingMore,
			loadMoreFailed,
			onLoadMore,
			onOpenThread,
		},
		conversation,
	);

	if (conversation) {
		return (
			<ConversationView
				threadId={conversation.threadId}
				mailboxId={conversation.mailboxId}
				subject={conversation.subject}
				selectedMessageId={conversation.messageId}
				spamRow={conversation.row}
				onBack={onBack}
				onOpenIntelligence={onToggleIntelligence}
				next={next}
				previous={previous}
				pastLast={pastLast}
			/>
		);
	}

	return <MailboxList returnTo={returnTo} />;
}

/* ------------------------------------------------------------------ */
/* Compound component assembly                                          */
/* ------------------------------------------------------------------ */

const MailboxPane = Object.assign(MailboxPaneProvider, {
	List: MailboxList,
	Reading: MailboxReading,
	Intelligence: MailboxIntelligence,
	Phone: MailboxPhone,
});

export { MailboxPane };
