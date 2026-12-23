import type { ReactNode } from "react";
import { KeyboardHintBar } from "./keyboard-hint-bar.js";
import {
	type ListState,
	MessageListEmpty,
	MessageListError,
	type MessageListFilter,
	MessageListLoading,
} from "./message-list-state.js";

/**
 * The frame around a message list: its header, its rows or what stands in for
 * them, and the keyboard hints on a desktop. The caller draws the rows.
 */
export function MessageListPane({
	listState,
	searchQuery,
	listFilter,
	listScopeLabel,
	errorMessage,
	onRetry,
	onReportError,
	isDesktop,
	selectionBar,
	listBody,
}: {
	/** Which surface stands in for the rows: they are loading, empty or failed. */
	listState: ListState;
	/** The active search, which switches the empty state to its search variant. */
	searchQuery?: string;
	/**
	 * What narrows the list. Without it the empty state cannot know it is
	 * filtered, so a surface that filters must pass this.
	 */
	listFilter?: MessageListFilter;
	/** Name of the collection, e.g. "Inbox". Passed to the empty state. */
	listScopeLabel?: string;
	/** What failed, shown word for word under the headline. */
	errorMessage?: string;
	onRetry?: () => void;
	onReportError?: () => void;
	/** Below the desktop width the pane drops its keyboard hints. */
	isDesktop: boolean;
	/**
	 * The pane header, mounted in every state of the list: a `SelectionTopBar`
	 * names the view while nothing is ticked and carries the count and the verbs
	 * from the first ticked row.
	 */
	selectionBar: ReactNode;
	/** The scrolling rows, shown while the list is ready. */
	listBody: ReactNode;
}) {
	return (
		<section className="relative flex h-full w-full flex-col outline-none">
			{selectionBar}

			{listState === "loading" ? (
				<div className="flex-1 overflow-y-auto">
					<MessageListLoading />
				</div>
			) : listState === "empty" ? (
				<MessageListEmpty
					filter={listFilter}
					scopeLabel={listScopeLabel}
					searchQuery={searchQuery}
				/>
			) : listState === "error" ? (
				<MessageListError
					message={errorMessage}
					onRetry={onRetry}
					onReport={onReportError}
				/>
			) : (
				listBody
			)}

			{isDesktop && <KeyboardHintBar className="mt-auto" />}
		</section>
	);
}
