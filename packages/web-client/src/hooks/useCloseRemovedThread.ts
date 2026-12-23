import { useCallback } from "react";
import { useCloseThread, useOpenThreadPath } from "../routing";

/**
 * Back to the list once the open message is archived, moved or deleted, before
 * the server answers. Without it the address keeps naming a message that has
 * left the list.
 */
export const useCloseRemovedThread = (): ((removedIds: string[]) => void) => {
	const closeThread = useCloseThread();
	const openMessageId = useOpenThreadPath()?.messageId;
	return useCallback(
		(removedIds) => {
			if (openMessageId && removedIds.includes(openMessageId)) closeThread();
		},
		[openMessageId, closeThread],
	);
};
