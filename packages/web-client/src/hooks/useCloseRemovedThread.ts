import { useCallback, useEffect, useRef } from "react";
import { useCloseThread } from "../routing";

/**
 * Back to the list once the open message is archived, moved or deleted, before
 * the server answers. Without it the address keeps naming a message that has
 * left the list.
 *
 * An action on a long conversation waits for its mail to load. Who has gone
 * somewhere else by then stays there.
 */
export const useCloseRemovedThread = (
	openMessageId: string | undefined,
): ((removedIds: string[]) => void) => {
	const closeThread = useCloseThread();
	const openRef = useRef<string>(undefined);
	useEffect(() => {
		openRef.current = openMessageId;
		return () => {
			openRef.current = undefined;
		};
	}, [openMessageId]);
	return useCallback(
		(removedIds) => {
			if (openRef.current && removedIds.includes(openRef.current))
				closeThread();
		},
		[closeThread],
	);
};
