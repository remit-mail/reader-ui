import { threadDetailOperationsListThreadMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { threadDetailOperationsListThreadMessages } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	InfiniteQueryObserver,
	infiniteQueryOptions,
	type QueryClient,
} from "@tanstack/react-query";

/**
 * A conversation, newest mail first. The server gives it 100 mails at a time, so
 * the first page has the mail a person opens it for.
 */
export const conversationOptions = (threadId: string) =>
	infiniteQueryOptions({
		queryKey: threadDetailOperationsListThreadMessagesQueryKey({
			path: { threadId },
			query: { order: "desc" },
		}),
		queryFn: async ({ pageParam, signal }) => {
			const { data } = await threadDetailOperationsListThreadMessages({
				path: { threadId },
				query: { order: "desc", continuationToken: pageParam },
				signal,
				throwOnError: true,
			});
			return data;
		},
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (lastPage) => lastPage.continuationToken,
	});

/** Every mail of a conversation, once all of its pages are here. */
export const loadConversation = async (
	queryClient: QueryClient,
	threadId: string,
): Promise<RemitImapThreadMessageResponse[]> => {
	const observer = new InfiniteQueryObserver(queryClient, {
		...conversationOptions(threadId),
		enabled: false,
	});
	// A query that nobody watches is given up when its screen closes.
	const release = observer.subscribe(() => {});
	try {
		let result = observer.getCurrentResult();
		// Another change to the conversation can cancel a page, so it is asked again.
		while (!result.data || result.hasNextPage) {
			await (result.data
				? observer.fetchNextPage({ cancelRefetch: false })
				: observer.refetch({ cancelRefetch: false }));
			result = observer.getCurrentResult();
			if (result.isError) throw result.error;
		}
		return result.data.pages.flatMap((page) => page.items);
	} finally {
		release();
	}
};
