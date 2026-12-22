import { sidebarOperationsListSidebarQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { sidebarOperationsListSidebar } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapSidebarFolderRow,
	RemitImapSidebarLabelRow,
} from "@remit/api-http-client/types.gen.ts";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { listPages } from "./list-pages";
import { OfflineUnavailableError } from "./offline-error";
import { STORED_HEADER } from "./offline-store";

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
		queryFn: async ({ client, queryKey, signal }): Promise<Sidebar> => {
			const sidebar: Sidebar = { labels: [], folders: [] };
			const pages = listPages(async (continuationToken) => {
				const { data, response } = await sidebarOperationsListSidebar({
					query: { continuationToken },
					signal,
					throwOnError: true,
				});
				// The offline copy is no newer than rows already on screen, so there
				// it is a refresh that failed.
				if (
					response.headers.has(STORED_HEADER) &&
					client.getQueryData(queryKey)
				)
					throw new OfflineUnavailableError("The sidebar was not refreshed.");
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

/** Ask for the sidebar again, once per change: a second call restarts the read. */
export const invalidateSidebar = (queryClient: QueryClient): Promise<void> =>
	queryClient.invalidateQueries({ queryKey: sidebarOptions().queryKey });
