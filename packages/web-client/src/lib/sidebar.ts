import {
	sidebarOperationsListSidebarQueryKey,
	unifiedThreadOperationsListAllThreadsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { sidebarOperationsListSidebar } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapSidebarFolderRow,
	RemitImapSidebarLabelRow,
} from "@remit/api-http-client/types.gen.ts";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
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
		queryFn: async ({ signal }): Promise<Sidebar> => {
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
		},
		staleTime: Infinity,
	});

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

/** Ask for the unified inbox's unread count again where its last load failed. */
export const retryInboxUnread = (queryClient: QueryClient): Promise<void> =>
	queryClient.refetchQueries(
		{
			queryKey: inboxUnreadQueryKey(),
			type: "active",
			predicate: ({ state }) => state.status === "error",
		},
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
