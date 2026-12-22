import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapConfigDescriptionResponse } from "@remit/api-http-client/types.gen.ts";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { buildMailboxRoleMap, labelForMailbox } from "../lib/folder-roles";
import { sidebarOptions } from "../lib/sidebar";
import { useFolderLabelTranslator } from "./useFolderLabelTranslator";

/**
 * What the undo notice says about a move, with the folder named as the sidebar
 * names it. Read from the cache when the move ends, so no mail row waits on it.
 */
export const useMovedTitle = (): ((mailboxId: string) => string) => {
	const queryClient = useQueryClient();
	const translator = useFolderLabelTranslator();
	return useCallback(
		(mailboxId) => {
			const folder = queryClient
				.getQueryData(sidebarOptions().queryKey)
				?.folders.find((one) => one.mailboxId === mailboxId);
			if (!folder) return "Moved";
			const config =
				queryClient.getQueryData<RemitImapConfigDescriptionResponse>(
					configOperationsGetConfigQueryKey(),
				);
			const role = buildMailboxRoleMap(
				config?.accounts.flatMap((account) => account.folderAppointments) ?? [],
			).get(mailboxId);
			return `Moved to ${labelForMailbox(folder, role, translator)}`;
		},
		[queryClient, translator],
	);
};
