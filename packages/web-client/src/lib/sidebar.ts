import {
	sidebarOperationsListSidebarQueryKey,
	unifiedThreadOperationsListAllThreadsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { sidebarOperationsListSidebar } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapSidebarFolderRow,
	RemitImapSidebarLabelRow,
} from "@remit/api-http-client/types.gen.ts";
import {
	type QueryClient,
	type QueryFunctionContext,
	queryOptions,
} from "@tanstack/react-query";
import {
	type CollectionCriteria,
	collectionUnreadQuery,
	UNIFIED_INBOX,
} from "./collection-criteria";
import { listPages } from "./list-pages";

/** Every label and every folder of every account, each with its unread count. */
export interface Sidebar {
	labels: RemitImapSidebarLabelRow[];
	folders: RemitImapSidebarFolderRow[];
}

/** Marks a list whose rows are asked for ahead of the sidebar and the unread count. */
export const ROWS_FIRST = { rowsFirst: true };

/**
 * Asks once no `ROWS_FIRST` list is being asked for, whether it answered, failed
 * or was left. The server answers one request at a time, and the sidebar and the
 * unread count each take it several times as long as a list.
 */
export const afterRows = async <T>(
	{ client, signal }: Pick<QueryFunctionContext, "client" | "signal">,
	ask: () => Promise<T>,
): Promise<T> => {
	const lists = () =>
		client
			.getQueryCache()
			.findAll({ predicate: ({ meta }) => meta?.rowsFirst === true });
	if (lists().length > 0) {
		// Requests that start together start in any order.
		await Promise.resolve();
		const openList = () =>
			lists().find(({ state }) => state.fetchStatus !== "idle");
		for (let list = openList(); list; list = openList())
			await list.promise?.catch(() => {});
		signal.throwIfAborted();
	}
	return ask();
};

const loadSidebar = async (signal: AbortSignal): Promise<Sidebar> => {
	const sidebar: Sidebar = { labels: [], folders: [] };
	const pages = listPages(async (continuationToken) => {
		const { data } = await sidebarOperationsListSidebar({
			query: { continuationToken },
			signal,
			throwOnError: true,
		});
		return data;
	});
	for await (const rows of pages) {
		for (const row of rows) {
			if (row.kind === "Label") sidebar.labels.push(row);
			else sidebar.folders.push(row);
		}
	}
	// The pages come in id and path order; the lists show the oldest first.
	sidebar.labels.sort((a, b) => a.createdAt - b.createdAt);
	sidebar.folders.sort((a, b) => a.createdAt - b.createdAt);
	return sidebar;
};

/**
 * The one read behind the sidebar and every screen that names a folder or a
 * label. It follows the pages to the end, so a load is whole or it fails.
 *
 * It never goes stale by age: whatever changes a row asks again through
 * `invalidateSidebar`.
 */
export const sidebarOptions = () =>
	queryOptions({
		queryKey: sidebarOperationsListSidebarQueryKey(),
		queryFn: (context) => afterRows(context, () => loadSidebar(context.signal)),
		staleTime: Infinity,
	});

/** No account lists the folder. Waiting will not change that. */
export const MAILBOX_ACCOUNT_MISSING =
	"Couldn't find this mailbox's account — reload to try again";

/** The account a folder belongs to, once the folders are here. */
export const accountOfMailbox = async (
	queryClient: QueryClient,
	mailboxId: string,
): Promise<string> => {
	const isIt = (row: RemitImapSidebarFolderRow) => row.mailboxId === mailboxId;
	const known = await queryClient.ensureQueryData(sidebarOptions());
	const folder =
		known.folders.find(isIt) ??
		(
			await queryClient.fetchQuery({ ...sidebarOptions(), staleTime: 0 })
		).folders.find(isIt);
	if (!folder) throw new Error(MAILBOX_ACCOUNT_MISSING);
	return folder.accountId;
};

/**
 * Matches the unified inbox's unread count under every filter, or only under
 * those that carry `criteria`.
 */
export const inboxUnreadQueryKey = (criteria: CollectionCriteria = {}) =>
	unifiedThreadOperationsListAllThreadsQueryKey({
		query: collectionUnreadQuery(UNIFIED_INBOX, criteria),
	});

/**
 * Ask for the unified inbox's unread count again. A first load is dropped too:
 * invalidating alone would keep its answer, which can be from before the change.
 */
export const invalidateInboxUnread = async (
	queryClient: QueryClient,
	criteria?: CollectionCriteria,
): Promise<void> => {
	const inboxUnread = { queryKey: inboxUnreadQueryKey(criteria) };
	await queryClient.cancelQueries(inboxUnread);
	await queryClient.invalidateQueries(inboxUnread);
};

/** Ask for the unified inbox's unread count again, or join a request already open. */
export const refreshInboxUnread = (queryClient: QueryClient): Promise<void> =>
	queryClient.invalidateQueries(
		{ queryKey: inboxUnreadQueryKey() },
		{ cancelRefetch: false },
	);

/**
 * Ask for the sidebar again, with the unified inbox's unread count, which is a
 * request of its own. Once per change: a second call restarts the reads.
 */
export const invalidateSidebar = async (
	queryClient: QueryClient,
): Promise<void> => {
	await Promise.all([
		queryClient.invalidateQueries({ queryKey: sidebarOptions().queryKey }),
		invalidateInboxUnread(queryClient),
	]);
};
