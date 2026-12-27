import { outboxOperationsListOutboxMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { outboxOperationsListOutboxMessages } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { OutboxMessageStatus } from "@remit/domain-enums";
import type { SearchFailure } from "@remit/ui";
import {
	type QueryClient,
	queryOptions,
	useQuery,
} from "@tanstack/react-query";
import { getErrorStatus, whyItFailed } from "../lib/error-classifier";
import { listPages } from "../lib/list-pages";
import { useNoConnection } from "./useNoConnection";

type Status = RemitImapOutboxMessageResponse["status"];

/** In one list, because a mail that moves between two lists can be in neither. */
const NOT_SENT: Status[] = Object.values(OutboxMessageStatus).filter(
	(status) => status !== OutboxMessageStatus.sent,
);

const loadOutbox = async (signal: AbortSignal, status?: Status[]) => {
	const items: RemitImapOutboxMessageResponse[] = [];
	const pages = listPages(async (continuationToken) => {
		const { data } = await outboxOperationsListOutboxMessages({
			query: { continuationToken, status },
			signal,
			throwOnError: true,
		});
		return data;
	});
	for await (const page of pages) items.push(...page);
	return { items };
};

/** A server that doesn't know `status` refuses it. It gives sent mail too. */
const loadNotSent = (signal: AbortSignal) =>
	loadOutbox(signal, NOT_SENT).catch((error: unknown) => {
		if (getErrorStatus(error) !== 400) throw error;
		return loadOutbox(signal);
	});

/**
 * Every mail written in remit that isn't sent, of every account. One that is
 * missing isn't gone for sure: it can be sent.
 */
export const outboxListOptions = () =>
	queryOptions({
		queryKey: outboxOperationsListOutboxMessagesQueryKey(),
		queryFn: ({ signal }) => loadNotSent(signal),
	});

const NO_MAILS: RemitImapOutboxMessageResponse[] = [];

type Mails = readonly RemitImapOutboxMessageResponse[];

/**
 * A read that began before a change doesn't have it, so it is stopped. Until the
 * next one answers, the time of the last read stays: 0 when there was none, because
 * then these are not all the mails.
 */
const changeOutboxList = (
	queryClient: QueryClient,
	change: (mails: Mails) => RemitImapOutboxMessageResponse[],
): void => {
	const { queryKey } = outboxListOptions();
	void queryClient.cancelQueries({ queryKey });
	const { data, dataUpdatedAt = 0 } = queryClient.getQueryState(queryKey) ?? {};
	const items = change(data?.items ?? NO_MAILS);
	if (!data && items.length === 0) return;
	queryClient.setQueryData(
		queryKey,
		{ ...data, items },
		{ updatedAt: dataUpdatedAt },
	);
};

/** What remit just made of a draft, also when that has another id than before. */
export const putInOutboxList = (
	queryClient: QueryClient,
	mail: RemitImapOutboxMessageResponse,
	idBefore = mail.outboxMessageId,
): void => {
	changeOutboxList(queryClient, (mails) => [
		mail,
		...mails.filter(
			({ outboxMessageId }) =>
				outboxMessageId !== mail.outboxMessageId &&
				outboxMessageId !== idBefore,
		),
	]);
	void queryClient.invalidateQueries({
		queryKey: outboxListOptions().queryKey,
	});
};

/**
 * It was sent or deleted, so it is no draft any more. The list is always read
 * again, because a change to it takes away that its last read failed.
 */
export const dropDraftFromOutboxList = (
	queryClient: QueryClient,
	outboxMessageId: string,
): void => {
	changeOutboxList(queryClient, (mails) =>
		mails.filter(
			(mail) =>
				mail.outboxMessageId !== outboxMessageId || mail.status !== "draft",
		),
	);
	void queryClient.invalidateQueries({
		queryKey: outboxListOptions().queryKey,
	});
};

/** With a `failure` nobody knows what the outbox holds, so it isn't empty. */
export const useOutboxList = () => {
	const query = useQuery(outboxListOptions());
	// A draft that was just saved can be in it before the first answer.
	const isUnread = query.dataUpdatedAt === 0;
	const isOffline = useNoConnection({
		data: isUnread ? undefined : query.data,
		isPlaceholderData: query.isPlaceholderData,
		isPaused: query.isPaused,
		error: query.error,
	});
	const failure: SearchFailure | undefined = isOffline
		? "offline"
		: isUnread && query.isError && !query.isFetching
			? {
					message: whyItFailed(query.error),
					onRetry: () => void query.refetch(),
				}
			: undefined;
	return {
		mails: query.data?.items ?? NO_MAILS,
		isLoading: isUnread && query.isFetching,
		failure,
	};
};
