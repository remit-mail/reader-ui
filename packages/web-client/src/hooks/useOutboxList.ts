import { outboxOperationsListOutboxMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { outboxOperationsListOutboxMessages } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { SearchFailure } from "@remit/ui";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { whyItFailed } from "../lib/error-classifier";
import { listPages } from "../lib/list-pages";
import { useNoConnection } from "./useNoConnection";

const loadOutbox = async (signal: AbortSignal) => {
	const items: RemitImapOutboxMessageResponse[] = [];
	const pages = listPages(async (continuationToken) => {
		const { data } = await outboxOperationsListOutboxMessages({
			query: { continuationToken },
			signal,
			throwOnError: true,
		});
		return data;
	});
	for await (const page of pages) items.push(...page);
	return { items };
};

/**
 * Every mail written in remit, of every account and status. A page holds the
 * newest of them all, so an older draft can be on any page.
 */
export const outboxListOptions = () =>
	queryOptions({
		queryKey: outboxOperationsListOutboxMessagesQueryKey(),
		queryFn: ({ signal }) => loadOutbox(signal),
	});

const NO_MAILS: RemitImapOutboxMessageResponse[] = [];

/** With a `failure` nobody knows what the outbox holds, so it isn't empty. */
export const useOutboxList = () => {
	const query = useQuery(outboxListOptions());
	const isOffline = useNoConnection(query);
	const failure: SearchFailure | undefined = isOffline
		? "offline"
		: query.isLoadingError
			? {
					message: whyItFailed(query.error),
					onRetry: () => void query.refetch(),
				}
			: undefined;
	return {
		mails: query.data?.items ?? NO_MAILS,
		isLoading: query.isLoading,
		failure,
	};
};
