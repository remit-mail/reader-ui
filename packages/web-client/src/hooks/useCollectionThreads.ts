/**
 * A collection listing — `GET /threads?starred=true`, served by the
 * `byStarred` index, `GET /threads?labelId=…`, one label's folder in every
 * account, or `GET /threads?muted=false`, the unified inbox — as one hook, so a
 * collection pane's list and its selection resolve from the same query.
 *
 * Resolving a selection from any other listing reintroduces issue #70 — the
 * INBOX-scoped listing cannot see a starred thread filed elsewhere, so its row
 * is clickable but resolves to nothing and no reading pane opens.
 *
 * The filters travel as query parameters rather than as a pass over the pages
 * loaded so far. A starred collection is paged, so a category whose mail sits
 * below the newest page rendered an empty list however much of it the
 * collection held (#308); the server answers the predicate over the whole
 * collection instead, and a page comes back full of matches.
 *
 * Free text is one of those parameters, so a search is this same paginated
 * query rather than a second, single-page one beside it. The separate one had
 * no error state of its own — an expired session read as "nothing matched" —
 * no continuation, so "Load more" was a dead button under a query, and its own
 * loading state, so a cached listing flashed the empty state while it was in
 * flight.
 */
import { unifiedThreadOperationsListAllThreadsQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { unifiedThreadOperationsListAllThreads } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	infiniteQueryOptions,
	useInfiniteQuery,
	useQuery,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
	type CollectionCriteria,
	collectionQuery,
	collectionUnreadQuery,
	type ThreadCollection,
} from "../lib/collection-criteria";
import { afterRows, ROWS_FIRST } from "../lib/sidebar";
import { useSidebar } from "./useSidebar";

export const collectionThreadsQueryKey = (
	collection: ThreadCollection,
	criteria: CollectionCriteria = {},
) =>
	unifiedThreadOperationsListAllThreadsQueryKey({
		query: collectionQuery(collection, criteria),
	});

export const collectionThreadsOptions = (
	collection: ThreadCollection,
	criteria: CollectionCriteria = {},
) =>
	infiniteQueryOptions({
		queryKey: collectionThreadsQueryKey(collection, criteria),
		// The signal ends the request of a list that is left before it answers.
		queryFn: async ({ pageParam, signal }) => {
			const { data: page } = await unifiedThreadOperationsListAllThreads({
				query: {
					...collectionQuery(collection, criteria),
					continuationToken: pageParam,
				},
				signal,
				throwOnError: true,
			});
			return page;
		},
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (lastPage) => lastPage.continuationToken,
		meta: "starred" in collection ? undefined : ROWS_FIRST,
		staleTime: 60_000,
	});

interface CollectionThreads {
	/** Every matching thread across the pages loaded so far, newest first. */
	threads: RemitImapThreadMessageResponse[];
	pageCount: number;
	isLoading: boolean;
	isError: boolean;
	error: unknown;
	refetch: () => void;
	fetchNextPage: () => void;
	hasNextPage: boolean;
	isFetchingNextPage: boolean;
	/** The next page failed. The rows already loaded stand. */
	isFetchNextPageError: boolean;
}

export function useCollectionThreads(
	collection: ThreadCollection,
	criteria: CollectionCriteria = {},
	enabled = true,
): CollectionThreads {
	const {
		data,
		isLoading,
		isError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	} = useInfiniteQuery({
		...collectionThreadsOptions(collection, criteria),
		enabled,
	});

	const threads = useMemo(
		() => (data?.pages ?? []).flatMap((page) => page.items ?? []),
		[data],
	);

	return {
		threads,
		pageCount: data?.pages.length ?? 0,
		isLoading,
		isError: isError && !isFetchNextPageError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	};
}

/**
 * How many of the collection's matching messages are unread, counted by the
 * server.
 *
 * Its own request, so no cursor enters the key and pressing "load more" cannot
 * move the number — the count is over the whole collection under the active
 * criteria, which is what the header claims it is. A page-length count grows
 * with every press and reads as a total, which is the defect this replaces
 * (#308). `results: false` reads the count alone: no rows are fetched or
 * enriched to answer it.
 *
 * A label with nothing narrowing it reads the number off its sidebar row, which
 * is the same count, so the two never differ and nothing is asked twice. The
 * sidebar's unified inbox row asks through this hook too: its folders' own
 * unread numbers would count the muted senders the list leaves out.
 *
 * Undefined until the server answers, and undefined when it cannot. The header
 * shows no number rather than a made-up one.
 */
export function useCollectionUnreadCount(
	collection: ThreadCollection,
	criteria: CollectionCriteria = {},
	enabled = true,
): number | undefined {
	const labelId =
		"labelId" in collection &&
		Object.values(criteria).every((value) => value === undefined)
			? collection.labelId
			: undefined;
	const { labels } = useSidebar({ enabled: labelId !== undefined });
	const query = collectionUnreadQuery(collection, criteria);
	const { data } = useQuery({
		queryKey: unifiedThreadOperationsListAllThreadsQueryKey({ query }),
		queryFn: (context) =>
			afterRows(context, async () => {
				const { data: page } = await unifiedThreadOperationsListAllThreads({
					query,
					signal: context.signal,
					throwOnError: true,
				});
				return page;
			}),
		enabled: enabled && labelId === undefined,
		staleTime: 60_000,
	});
	return labelId === undefined
		? data?.count
		: labels.find((label) => label.labelId === labelId)?.unreadCount;
}
