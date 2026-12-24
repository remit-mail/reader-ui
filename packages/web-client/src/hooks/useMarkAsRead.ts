import {
	messageBulkOperationsUpdateFlagsMutation,
	threadDetailOperationsListThreadMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	MessageBulkOperationsUpdateFlagsData,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	matchMutation,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { runChunkedMutation } from "../lib/bulk-actions";
import { invalidateSidebar } from "../lib/sidebar";
import {
	cancelThreadListQueries,
	invalidateThreadListQueries,
	patchThreadListQueries,
	restoreThreadListQueries,
	snapshotThreadListQueries,
	type ThreadMessagesData,
	type ThreadMutationContext,
	threadListCacheKeys,
} from "../lib/thread-list-cache";

interface UseMarkAsReadOptions {
	messages: RemitImapThreadMessageResponse[];
	expandedIds: Set<string>;
	threadId: string;
	mailboxId: string;
}

/**
 * Marks mail read or unread because a person asked for it. An open conversation
 * listens for this key, so mail marked unread there stays unread. Every control
 * that marks mail unread sends it through this.
 */
export const markReadByHand = {
	...messageBulkOperationsUpdateFlagsMutation(),
	mutationKey: ["mark-read-by-hand"],
};

/**
 * Dwell before a message the user is viewing is marked read. A glance closed
 * within this window leaves it unread (#140). Applied by the single shared
 * trigger below, so the unified inbox and the mailbox thread views agree.
 */
export const MARK_READ_DELAY_MS = 3000;

/**
 * Fire `markRead` for `messageIds` after `delayMs`. Returns a canceller the
 * caller runs on unmount or when the selection changes before the dwell
 * elapses; an empty list schedules nothing, and a non-positive delay fires at
 * once. Framework-agnostic so the timing can be exercised with fake timers.
 */
export const scheduleMarkRead = (
	messageIds: string[],
	delayMs: number,
	markRead: (ids: string[]) => void,
): (() => void) => {
	if (messageIds.length === 0) return () => {};
	if (delayMs <= 0) {
		markRead(messageIds);
		return () => {};
	}
	const timer = setTimeout(() => markRead(messageIds), delayMs);
	return () => clearTimeout(timer);
};

/**
 * The mailboxes whose cached listings a batch of message mutations affects.
 *
 * A conversation spans mailboxes (#46), so marking a thread read can touch a
 * received message in INBOX and the user's own reply in Sent at once, and each
 * one's lists live under its own mailbox key. Falls back to the browsed mailbox
 * for ids the thread's messages do not cover.
 */
export const resolveMailboxesForMessages = (
	messageIds: Iterable<string>,
	messages: RemitImapThreadMessageResponse[],
	fallbackMailboxId: string,
): string[] => {
	const byMessageId = new Map(
		messages.map((message) => [message.messageId, message.mailboxId]),
	);
	const mailboxIds = new Set<string>();
	for (const messageId of messageIds) {
		mailboxIds.add(byMessageId.get(messageId) ?? fallbackMailboxId);
	}
	return [...mailboxIds];
};

export const setReadOnItems = (
	items: RemitImapThreadMessageResponse[],
	messageIds: Set<string>,
	isRead: boolean,
): RemitImapThreadMessageResponse[] =>
	items.map((item) =>
		messageIds.has(item.messageId) ? { ...item, isRead } : item,
	);

/**
 * Pure helper: pick the message IDs that should be marked as read.
 *
 * A message is eligible when it is currently unread, currently expanded,
 * and has not already been marked (or is mid-flight) during this thread
 * view. Extracted so the policy can be exercised without rendering React.
 */
export const selectMessagesToMarkRead = (
	messages: RemitImapThreadMessageResponse[],
	expandedIds: Set<string>,
	alreadyMarked: Set<string>,
	pending: Set<string>,
): string[] =>
	messages
		.filter(
			(m) =>
				!m.isRead &&
				expandedIds.has(m.threadMessageId) &&
				!alreadyMarked.has(m.messageId) &&
				!pending.has(m.messageId),
		)
		.map((m) => m.messageId);

export const useMarkAsRead = ({
	messages,
	expandedIds,
	threadId,
	mailboxId,
}: UseMarkAsReadOptions) => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const markedAsReadRef = useRef<Set<string>>(new Set());
	const pendingRef = useRef<Set<string>>(new Set());
	/** Mail the person marked unread, until they close it. */
	const keptUnreadRef = useRef<Set<string>>(new Set());
	/** The expanded mail, or undefined while the conversation loads. */
	const openIdsRef = useRef<Set<string> | undefined>(undefined);

	// Taken from the press and not from the messages: the list beside the
	// conversation changes no message here until the next refetch.
	useEffect(
		() =>
			queryClient.getMutationCache().subscribe((event) => {
				if (event.type !== "updated" || event.action.type !== "pending") return;
				const { mutationKey } = markReadByHand;
				if (!matchMutation({ mutationKey }, event.mutation)) return;
				const { body }: Pick<MessageBulkOperationsUpdateFlagsData, "body"> =
					event.action.variables;
				if (body.isRead !== false) return;
				for (const id of body.messageIds) {
					markedAsReadRef.current.delete(id);
					if (openIdsRef.current?.has(id) ?? true)
						keptUnreadRef.current.add(id);
				}
			}),
		[queryClient],
	);

	useEffect(() => {
		const openIds = new Set(
			messages
				.filter(({ threadMessageId }) => expandedIds.has(threadMessageId))
				.map(({ messageId }) => messageId),
		);
		for (const id of openIdsRef.current ?? [])
			if (!openIds.has(id)) keptUnreadRef.current.delete(id);
		openIdsRef.current = messages.length > 0 ? openIds : undefined;
	}, [messages, expandedIds]);

	// Nobody asked for this write and nobody is waiting on it — it fires after a
	// dwell on an open message. The rollback and the banner below are the whole
	// of its failure, so a refusal must not take the screen down with it.
	const { mutate: markAsRead } = useMutation({
		...messageBulkOperationsUpdateFlagsMutation(),
		onMutate: async (variables): Promise<ThreadMutationContext> => {
			const messageIds = new Set(variables.body.messageIds ?? []);
			const isRead = variables.body.isRead ?? true;

			const threadMessagesPrefix =
				threadDetailOperationsListThreadMessagesQueryKey({
					path: { threadId },
				});
			const listPrefixes = threadListCacheKeys(
				resolveMailboxesForMessages(messageIds, messages, mailboxId),
			);

			await Promise.all([
				queryClient.cancelQueries({ queryKey: threadMessagesPrefix }),
				cancelThreadListQueries(queryClient, listPrefixes),
			]);

			const previousThreadMessages = queryClient
				.getQueriesData<ThreadMessagesData>({ queryKey: threadMessagesPrefix })
				.filter(
					(entry): entry is [readonly unknown[], ThreadMessagesData] =>
						entry[1] !== undefined,
				)
				.map(([queryKey, data]) => ({ queryKey, data }));

			const previousThreadsList = snapshotThreadListQueries(
				queryClient,
				listPrefixes,
			);

			queryClient.setQueriesData<ThreadMessagesData>(
				{ queryKey: threadMessagesPrefix },
				(old) => {
					if (!old) return old;
					return {
						...old,
						items: setReadOnItems(old.items, messageIds, isRead),
					};
				},
			);

			patchThreadListQueries(queryClient, listPrefixes, (items) =>
				setReadOnItems(items, messageIds, isRead),
			);

			return {
				threadMessagesPrefix,
				listPrefixes,
				previousThreadMessages,
				previousThreadsList,
			};
		},
		onSuccess: (_data, variables) => {
			const messageIds = variables.body.messageIds ?? [];
			for (const id of messageIds) {
				markedAsReadRef.current.add(id);
				pendingRef.current.delete(id);
			}
		},
		onError: (error, variables, context) => {
			const messageIds = variables.body.messageIds ?? [];
			for (const id of messageIds) {
				pendingRef.current.delete(id);
			}
			if (context) {
				for (const entry of context.previousThreadMessages) {
					queryClient.setQueryData(entry.queryKey, entry.data);
				}
				restoreThreadListQueries(queryClient, context.previousThreadsList);
			}
			const isRead = variables.body.isRead ?? true;
			pushError({
				title: isRead ? "Couldn't mark as read" : "Couldn't mark as unread",
				detail: formatErrorDetail(error),
				error,
			});
		},
		onSettled: (_data, _err, _vars, context) => {
			if (!context) return;
			queryClient.invalidateQueries({ queryKey: context.threadMessagesPrefix });
			invalidateThreadListQueries(queryClient, context.listPrefixes);
			void invalidateSidebar(queryClient);
		},
	});

	const markMessagesRead = useCallback(
		(messageIds: string[]) => {
			const idsToMark = messageIds.filter(
				(id) =>
					!markedAsReadRef.current.has(id) &&
					!pendingRef.current.has(id) &&
					!keptUnreadRef.current.has(id),
			);
			if (idsToMark.length === 0) return;

			for (const id of idsToMark) {
				pendingRef.current.add(id);
			}

			markAsRead({
				body: {
					messageIds: idsToMark,
					isRead: true,
				},
			});
		},
		[markAsRead],
	);

	const eligibleIds = useMemo(
		() =>
			selectMessagesToMarkRead(
				messages,
				expandedIds,
				markedAsReadRef.current,
				pendingRef.current,
			),
		[messages, expandedIds],
	);

	// Mark as read after a short dwell on the open message. Changing the
	// selection or leaving the view before the dwell elapses cancels the pending
	// mark, so a glance stays unread (#140).
	useEffect(
		() =>
			scheduleMarkRead(eligibleIds, MARK_READ_DELAY_MS, (ids) => {
				if (navigator.onLine) markMessagesRead(ids);
			}),
		[eligibleIds, markMessagesRead],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: intentionally clears state on threadId change; adding threadId to deps causes stale closure issues
	useEffect(() => {
		markedAsReadRef.current.clear();
		pendingRef.current.clear();
		keptUnreadRef.current.clear();
	}, [threadId]);
};

/**
 * Standalone hook that exposes a `toggleReadFor` function to mark a set of
 * messages as read or unread. Designed for multi-select mark-read (PR 1)
 * and swipe-to-read (PR 2) use cases that operate outside a thread view.
 */
export const useToggleReadFor = (options: {
	mailboxId: string;
	/** The open conversation, whose own copy of the messages then refreshes too. */
	threadId?: string;
	/**
	 * The threads the ids may come from, when the caller has them. A selection in
	 * the unified inbox or Flagged spans mailboxes, so the listings to invalidate
	 * are the ones each message actually lives in.
	 */
	messages?: RemitImapThreadMessageResponse[];
}) => {
	const { mailboxId, threadId, messages } = options;
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();

	const { mutateAsync, isPending } = useMutation({
		...markReadByHand,
		onError: (error, variables) => {
			const isRead = variables.body.isRead ?? true;
			pushError({
				title: isRead ? "Couldn't mark as read" : "Couldn't mark as unread",
				detail: formatErrorDetail(error),
				error,
			});
		},
		onSettled: (_data, _error, variables) => {
			if (threadId)
				queryClient.invalidateQueries({
					queryKey: threadDetailOperationsListThreadMessagesQueryKey({
						path: { threadId },
					}),
				});
			invalidateThreadListQueries(
				queryClient,
				threadListCacheKeys(
					resolveMailboxesForMessages(
						variables.body.messageIds ?? [],
						messages ?? [],
						mailboxId,
					),
				),
			);
		},
	});

	const toggleReadFor = useCallback(
		(messageIds: string[], isRead: boolean) => {
			if (messageIds.length === 0) return;
			void runChunkedMutation(messageIds, (chunk) =>
				mutateAsync({ body: { messageIds: chunk, isRead } }),
			).then(() => invalidateSidebar(queryClient));
		},
		[mutateAsync, queryClient],
	);

	return { toggleReadFor, isPending };
};
