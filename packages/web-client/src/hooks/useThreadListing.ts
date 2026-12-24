import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type InfiniteData,
	type QueryKey,
	type UseInfiniteQueryOptions,
	useInfiniteQuery,
} from "@tanstack/react-query";
import { useMemo } from "react";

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
	isLoading: boolean;
	/** A request for any of its pages is open. */
	isFetching: boolean;
	/** The rows are another listing's, until this one answers. */
	isPlaceholderData: boolean;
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
		isLoading,
		isFetching,
		isPlaceholderData,
		isError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	} = useInfiniteQuery(options);

	const threads = useMemo(
		() => (data?.pages ?? []).flatMap((page) => page.items ?? []),
		[data],
	);

	return {
		threads,
		pageCount: data?.pages.length ?? 0,
		isLoading,
		isFetching,
		isPlaceholderData,
		isError: isError && !isFetchNextPageError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	};
}
