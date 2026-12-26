import type {
	RemitImapAccountResponse,
	RemitImapSidebarFolderRow,
	RemitImapSidebarLabelRow,
} from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { sidebarOptions } from "../lib/sidebar";
import { useNoConnection } from "./useNoConnection";

const NO_LABELS: RemitImapSidebarLabelRow[] = [];
const NO_FOLDERS: RemitImapSidebarFolderRow[] = [];

interface SidebarOptions {
	enabled?: boolean;
}

/**
 * The user's labels and folders, from the one cached sidebar read.
 *
 * `isError` is the first load failing. A later failure leaves the rows on
 * screen, so it is not a state a screen has to draw.
 */
export const useSidebar = ({ enabled = true }: SidebarOptions = {}) => {
	const query = useQuery({ ...sidebarOptions(), enabled });
	const isOffline = useNoConnection(query);
	return {
		labels: query.data?.labels ?? NO_LABELS,
		folders: query.data?.folders ?? NO_FOLDERS,
		isPending: query.isPending,
		isOffline,
		isError: query.isLoadingError,
		error: query.error,
		refetch: query.refetch,
	};
};

/** One account's folders. Asks for nothing until there is an account. */
export const useAccountFolders = (
	accountId: string | undefined,
	{ enabled = true }: SidebarOptions = {},
) => {
	const { folders: all, ...state } = useSidebar({
		enabled: enabled && !!accountId,
	});
	const folders = useMemo(
		() => all.filter((folder) => folder.accountId === accountId),
		[all, accountId],
	);
	return { ...state, folders };
};

/** Each account's folders, in the accounts' own order. */
export const useFoldersByAccount = (
	accounts: readonly RemitImapAccountResponse[],
) => {
	const { folders, ...state } = useSidebar();
	const foldersByAccount = useMemo(
		() =>
			accounts.map(({ accountId }) =>
				folders.filter((folder) => folder.accountId === accountId),
			),
		[accounts, folders],
	);
	return { ...state, foldersByAccount };
};
