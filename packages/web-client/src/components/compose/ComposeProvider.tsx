import { createContext, useCallback, useContext, useMemo, useRef } from "react";
import { useRescueTexts } from "../../hooks/useRescueTexts";
import type { ReplyMode } from "../../routing";

/**
 * What a composer opened on. The three ways to answer a message are the path
 * segment `$mode` verbatim, so the address and the form say one word each
 * rather than translating between two vocabularies.
 */
export type ComposeMode = ReplyMode | "new";

/**
 * Putting text in an open reply from outside it is the only thing here. Which draft
 * is being written, and whether a composer is on screen at all, are the address's
 * answers — `useComposeDraftId` and `useIsComposing`. A second copy here is what let
 * a reply's draft turn up in the next new message.
 */
type InsertIntoReply = (text: string) => void;

interface ComposeContextValue {
	insertIntoOpenReply: (sourceMessageId: string, text: string) => boolean;
	registerOpenReply: (
		sourceMessageId: string,
		insert: InsertIntoReply,
	) => () => void;
}

const ComposeContext = createContext<ComposeContextValue | undefined>(
	undefined,
);

export const ComposeProvider = ({
	children,
}: {
	children: React.ReactNode;
}) => {
	useRescueTexts();

	const openReplies = useRef(new Map<string, InsertIntoReply>());

	const insertIntoOpenReply = useCallback(
		(sourceMessageId: string, text: string): boolean => {
			const insert = openReplies.current.get(sourceMessageId);
			if (!insert) return false;
			insert(text);
			return true;
		},
		[],
	);

	const registerOpenReply = useCallback(
		(sourceMessageId: string, insert: InsertIntoReply) => {
			openReplies.current.set(sourceMessageId, insert);
			return () => {
				if (openReplies.current.get(sourceMessageId) === insert)
					openReplies.current.delete(sourceMessageId);
			};
		},
		[],
	);

	const value = useMemo(
		() => ({ insertIntoOpenReply, registerOpenReply }),
		[insertIntoOpenReply, registerOpenReply],
	);

	return (
		<ComposeContext.Provider value={value}>{children}</ComposeContext.Provider>
	);
};

export const useCompose = (): ComposeContextValue => {
	const context = useContext(ComposeContext);
	if (!context) {
		throw new Error("useCompose must be used within a ComposeProvider");
	}
	return context;
};
