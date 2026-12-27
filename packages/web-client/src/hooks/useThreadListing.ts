import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type InfiniteData,
	type QueryKey,
	type UseInfiniteQueryOptions,
	useInfiniteQuery,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { useNoConnection } from "./useNoConnection";

export interface ThreadPage {
	items?: RemitImapThreadMessageResponse[];
}

export type ThreadListingOptions<
	Page extends ThreadPage,
	Key extends QueryKey,
> = UseInfiniteQueryOptions<
	Page,
	Error,
	InfiniteData<Page>,
	Key,
	string | undefined
>;

export interface ThreadListing {
	/** Every matching thread across the pages loaded so far, newest first. */
	threads: RemitImapThreadMessageResponse[];
	pageCount: number;
	/** No answer yet, also when a change to the mail cancelled the request. */
	isLoading: boolean;
	/** A request for any of its pages is open. */
	isFetching: boolean;
	/** The rows are another listing's, until this one answers. */
	isPlaceholderData: boolean;
	/** No connection, so nothing is known about the list. */
	isOffline: boolean;
	isError: boolean;
	error: unknown;
	refetch: () => void;
	fetchNextPage: () => void;
	hasNextPage: boolean;
	isFetchingNextPage: boolean;
	/** The next page failed. The rows already loaded stand. */
	isFetchNextPageError: boolean;
}

export function useThreadListing<Page extends ThreadPage, Key extends QueryKey>(
	options: ThreadListingOptions<Page, Key>,
): ThreadListing {
	const {
		data,
		isPending,
		isFetching,
		isPlaceholderData,
		isPaused,
		isError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	} = useInfiniteQuery(options);
	const isOffline = useNoConnection({
		data,
		isPlaceholderData,
		isPaused,
		error,
	});

	// The rows of the list before this one are not this one's.
	const pages = isOffline ? undefined : data?.pages;
	const threads = useMemo(
		() => (pages ?? []).flatMap((page) => page.items ?? []),
		[pages],
	);

	return {
		threads,
		pageCount: pages?.length ?? 0,
		isLoading: isPending && !isOffline,
		isFetching,
		isPlaceholderData,
		isOffline,
		isError: isError && !isFetchNextPageError && !isOffline,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	};
}
