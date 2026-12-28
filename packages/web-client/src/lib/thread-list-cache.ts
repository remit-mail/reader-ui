import {
	threadDetailOperationsListThreadMessagesQueryKey,
	threadOperationsListThreadsQueryKey,
	threadOperationsSearchThreadsQueryKey,
	unifiedThreadOperationsListAllThreadsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	matchQuery,
	type QueryClient,
	type QueryFilters,
} from "@tanstack/react-query";
import { inboxUnreadQueryKey } from "./sidebar.js";
import { patchThreadListCache, type ThreadListCache } from "./thread-cache.js";

export interface SnapshotEntry<T> {
	queryKey: readonly unknown[];
	data: T;
}

export type ThreadListSnapshotEntry = SnapshotEntry<ThreadListCache>;

/**
 * The rollback state an optimistic thread mutation captures in `onMutate`.
 *
 * The shape belongs to the snapshot/restore helpers below rather than to any
 * one mutation, so mark-read, star, delete and move all carry the same one
 * (#868).
 */
export interface ThreadMutationContext {
	listPrefixes: ReadonlyArray<readonly unknown[]>;
	previousThreadsList: ThreadListSnapshotEntry[];
}

/** The list and search caches of these folders alone, as query-key prefixes. */
export const folderListCacheKeys = (
	mailboxIds: Iterable<string>,
): Array<readonly unknown[]> =>
	[...new Set(mailboxIds)].flatMap((mailboxId) => [
		threadOperationsListThreadsQueryKey({ path: { mailboxId } }),
		threadOperationsSearchThreadsQueryKey({ path: { mailboxId } }),
	]);

/**
 * Every cached thread listing the given mailboxes feed, as query-key prefixes:
 * each mailbox's list and search caches, plus the unified cross-account listing
 * that backs the unified inbox and the Flagged view. With a `threadId` that
 * conversation too, which is cached in the same pages.
 *
 * A thread-list mutation (mark read, star, delete, move) has to reach all of
 * them. When a hook hand-copies a subset, a view reading from a listing it
 * forgot serves a stale page until reload: the unified inbox kept its unread
 * dot after a message was read because the read mutation patched the
 * per-mailbox caches but not the unified one (#140). This is the single source
 * every mutation hook resolves its keys from, so the set can never drift
 * between them (part of #149). React Query matches by prefix, so each key also
 * covers its option variants (order, pagination) without enumerating them.
 */
export const threadListCacheKeys = (
	mailboxIds: Iterable<string>,
	threadId?: string,
): ReadonlyArray<readonly unknown[]> => {
	const keys = folderListCacheKeys(mailboxIds);
	keys.push(unifiedThreadOperationsListAllThreadsQueryKey());
	if (threadId)
		keys.push(
			threadDetailOperationsListThreadMessagesQueryKey({ path: { threadId } }),
		);
	return keys;
};

/** Matches every cached query of the operation a query key belongs to. */
const everyQueryOf = ([{ _id }]: readonly [{ _id: string }]) => [{ _id }];

/** Matches the open thread's messages, whichever thread that is. */
export const OPEN_THREAD: readonly unknown[] = everyQueryOf(
	threadDetailOperationsListThreadMessagesQueryKey({ path: { threadId: "" } }),
);

/**
 * Every cached thread listing and open conversation. Mail a delete was refused
 * for sits in a folder the client did not know about, so no narrower set of
 * keys is sure to hold it.
 */
export const EVERY_THREAD_LISTING: ReadonlyArray<readonly unknown[]> = [
	everyQueryOf(
		threadOperationsListThreadsQueryKey({ path: { mailboxId: "" } }),
	),
	everyQueryOf(
		threadOperationsSearchThreadsQueryKey({ path: { mailboxId: "" } }),
	),
	everyQueryOf(unifiedThreadOperationsListAllThreadsQueryKey()),
	OPEN_THREAD,
];

/**
 * The listings under a prefix. The unified inbox's unread count is cached under
 * the same operation, but it holds no rows and `invalidateInboxUnread` asks for
 * it, so refreshing it here as well would ask for it twice.
 */
const listingsUnder = (queryKey: readonly unknown[]): QueryFilters => {
	const inboxUnread = { queryKey: inboxUnreadQueryKey() };
	return { queryKey, predicate: (query) => !matchQuery(inboxUnread, query) };
};

export const cancelThreadListQueries = (
	queryClient: QueryClient,
	prefixes: ReadonlyArray<readonly unknown[]>,
): Promise<unknown> =>
	Promise.all(
		prefixes.map((queryKey) =>
			queryClient.cancelQueries(listingsUnder(queryKey)),
		),
	);

export const snapshotThreadListQueries = (
	queryClient: QueryClient,
	prefixes: ReadonlyArray<readonly unknown[]>,
): ThreadListSnapshotEntry[] =>
	prefixes
		.flatMap((queryKey) =>
			queryClient.getQueriesData<ThreadListCache>(listingsUnder(queryKey)),
		)
		.filter(
			(entry): entry is [readonly unknown[], ThreadListCache] =>
				entry[1] !== undefined,
		)
		.map(([queryKey, data]) => ({ queryKey, data }));

/**
 * Run `patchItems` over every cached listing under `prefixes`, whichever shape
 * each holds — the shape-tolerant `patchThreadListCache` covers both the
 * single-shot page and the infinite query every list reads.
 */
export const patchThreadListQueries = (
	queryClient: QueryClient,
	prefixes: ReadonlyArray<readonly unknown[]>,
	patchItems: (
		items: RemitImapThreadMessageResponse[],
	) => RemitImapThreadMessageResponse[],
): void => {
	const updater = (old: unknown) => patchThreadListCache(old, patchItems);
	for (const queryKey of prefixes) {
		queryClient.setQueriesData(listingsUnder(queryKey), updater);
	}
};

export const restoreThreadListQueries = (
	queryClient: QueryClient,
	snapshot: ThreadListSnapshotEntry[],
): void => {
	for (const entry of snapshot) {
		queryClient.setQueryData(entry.queryKey, entry.data);
	}
};

/** Asks once for each listing, also for one that several prefixes cover. */
export const invalidateThreadListQueries = (
	queryClient: QueryClient,
	prefixes: ReadonlyArray<readonly unknown[]>,
): Promise<unknown> => {
	const listings = prefixes.map(listingsUnder);
	return queryClient.invalidateQueries({
		predicate: (query) =>
			listings.some((listing) => matchQuery(listing, query)),
	});
};
