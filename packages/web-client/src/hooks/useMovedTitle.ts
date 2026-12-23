import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapConfigDescriptionResponse } from "@remit/api-http-client/types.gen.ts";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { labelForMailboxId } from "../lib/folder-roles";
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
			const label = labelForMailboxId(
				mailboxId,
				queryClient.getQueryData(sidebarOptions().queryKey)?.folders ?? [],
				queryClient.getQueryData<RemitImapConfigDescriptionResponse>(
					configOperationsGetConfigQueryKey(),
				)?.accounts ?? [],
				translator,
			);
			return label ? `Moved to ${label}` : "Moved";
		},
		[queryClient, translator],
	);
};
