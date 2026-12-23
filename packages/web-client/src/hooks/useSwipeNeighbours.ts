import {
	messageOperationsDescribeMessageOptions,
	threadDetailOperationsListThreadMessagesOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { NeighbourMail } from "@remit/ui";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import {
	type RefObject,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";

/** With fewer conversations than this after the open one, a page is asked for. */
const LOAD_AHEAD = 5;
/** The most pages one open mail asks for. The list loads any further ones. */
const PAGES_AHEAD = 3;

interface Listing {
	/** The rows in the order the list shows them. */
	rows: RemitImapThreadMessageResponse[];
	/** How many pages the list holds. */
	pageCount: number;
	hasMore: boolean;
	isLoadingMore: boolean;
	loadMoreFailed: boolean;
	onLoadMore: () => void;
	onOpenThread: (
		target: { threadId: string; messageId: string },
		options: { replace: true },
	) => void;
}

interface SwipeNeighbours {
	next: NeighbourMail | undefined;
	previous: NeighbourMail | undefined;
	/** What stands past the last mail, while the list may hold more. */
	pastLast: string | undefined;
	/** The row the list scrolls to when the reader comes back to it. */
	returnTo: RefObject<string | undefined>;
}

/**
 * The mail either side of the open one, for a phone that shows one or the other:
 * the list or the mail.
 *
 * A neighbour is another conversation. A folder lists every message, and the
 * open conversation already shows all of its own.
 *
 * Reading a mail can take its row out of the list, under the Unread filter for
 * one. The open mail then keeps the place its row had.
 *
 * A swipe replaces the open mail in the history, so Back leaves for the list
 * whatever the reader swiped through.
 */
export const useSwipeNeighbours = (
	{
		rows,
		pageCount,
		hasMore,
		isLoadingMore,
		loadMoreFailed,
		onLoadMore,
		onOpenThread,
	}: Listing,
	open: { threadId: string; messageId?: string } | undefined,
): SwipeNeighbours => {
	const listedAt = open
		? rows.findIndex((row) => row.messageId === open.messageId)
		: -1;
	const [seen, setSeen] = useState({ messageId: "", at: -1, pages: 0 });
	if (
		open?.messageId &&
		listedAt >= 0 &&
		(seen.messageId !== open.messageId || seen.at !== listedAt)
	)
		setSeen({
			messageId: open.messageId,
			at: listedAt,
			pages: seen.messageId === open.messageId ? seen.pages : pageCount,
		});

	const isListed = listedAt >= 0;
	const at =
		isListed || seen.messageId !== open?.messageId ? listedAt : seen.at;
	const isOther = (row: RemitImapThreadMessageResponse) =>
		row.threadId !== open?.threadId;
	const after =
		at < 0 ? [] : rows.slice(isListed ? at + 1 : at).filter(isOther);
	const next = after.at(0);
	const previous =
		at < 0 ? undefined : rows.slice(0, at).filter(isOther).at(-1);

	// A page can bring no conversation the list shows, so one page may not do. A
	// page that failed waits for the reader, at the list's own control.
	const needsPage =
		at >= 0 &&
		new Set(after.map((row) => row.threadId)).size < LOAD_AHEAD &&
		pageCount < seen.pages + PAGES_AHEAD &&
		hasMore &&
		!isLoadingMore &&
		!loadMoreFailed
			? pageCount + 1
			: undefined;
	useEffect(() => {
		if (needsPage) onLoadMore();
	}, [needsPage, onLoadMore]);
	const isOnline = useSyncExternalStore(onlineManager.subscribe, () =>
		onlineManager.isOnline(),
	);
	// Offline, the page may still come from the saved mail, so it is asked for. One
	// that fails is asked for again once the network is back.
	const pastLast = !hasMore
		? undefined
		: !needsPage && !isLoadingMore && !loadMoreFailed
			? "Go back to the list for more mail"
			: !isOnline
				? "More mail loads when you're online"
				: loadMoreFailed
					? "Couldn't load more mail"
					: "Loading more mail";

	// Both neighbours are on their way before a finger asks for them. Fetching a
	// mail does not mark it read.
	const queryClient = useQueryClient();
	const ahead = [next, previous].flatMap((row) => row ?? []);
	const aheadKey = ahead.map((row) => row.messageId).join();
	// biome-ignore lint/correctness/useExhaustiveDependencies: the key names the rows
	useEffect(() => {
		for (const { threadId, messageId } of ahead) {
			queryClient.prefetchQuery(
				threadDetailOperationsListThreadMessagesOptions({ path: { threadId } }),
			);
			queryClient.prefetchQuery(
				messageOperationsDescribeMessageOptions({ path: { messageId } }),
			);
		}
	}, [aheadKey, queryClient]);

	const returnTo = useRef<string>(undefined);
	const place = isListed ? open?.messageId : (next ?? previous)?.messageId;
	useEffect(() => {
		if (open) returnTo.current = place;
	}, [open, place]);

	const neighbour = (
		row: RemitImapThreadMessageResponse | undefined,
	): NeighbourMail | undefined =>
		row && {
			from: row.fromName ?? row.fromEmail ?? "",
			subject: row.subject || "(No subject)",
			snippet: row.snippet ?? "",
			onOpen: () =>
				onOpenThread(
					{ threadId: row.threadId, messageId: row.messageId },
					{ replace: true },
				),
		};

	return {
		next: neighbour(next),
		previous: neighbour(previous),
		pastLast,
		returnTo,
	};
};
