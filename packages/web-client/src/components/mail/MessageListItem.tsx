/**
 * MessageListItem — the mailbox list's adapter onto the shared `MessageRow`.
 *
 * It maps an API thread to the row's `ThreadRowData` shape and supplies the one
 * thing only the mailbox list has: rows that are links, on desktop. Everything
 * visual and interactive lives in `MessageRow`, which the unified inbox and Flagged
 * render too.
 */
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";

import type {
	Density,
	SelectionModifiers,
	SenderTrustLevel,
	ThreadRowData,
} from "@remit/ui";
import { memo } from "react";
import { toDisplayCategory } from "../../lib/display-category";
import { formatEmailDate } from "../../lib/format";
import { rowSettlement } from "../../lib/row-settlement";
import { spamRowMark } from "../../lib/spam";
import { useOpenThread } from "../../routing";
import { MessageRow, type MessageRowProps } from "./MessageRow";

interface MessageListItemProps {
	thread: RemitImapThreadMessageResponse;
	mailboxId: string;
	/** Every account's Spam folder, which tells a moved row from a suspected one. */
	junkMailboxIds: ReadonlySet<string>;
	isSelected: boolean;
	isFocused?: boolean;
	isTabStop?: boolean;
	onFocusRow?: (messageId: string) => void;
	isChecked: boolean;
	onToggleCheck: (id: string) => void;
	onRowSelect: (messageId: string, modifiers: SelectionModifiers) => boolean;
	messageCount?: number;
	isMultiSelectMode?: boolean;
	onLongPress?: (messageId: string) => void;
	isDesktop: boolean;
	density?: Density;
	swipesFor: MessageRowProps["swipesFor"];
}

/**
 * Map a RemitImapThreadMessageResponse to the ThreadRowData shape the shared
 * row renders.
 */
export const threadToRowData = (
	thread: RemitImapThreadMessageResponse,
	junkMailboxIds: ReadonlySet<string>,
	messageCount?: number,
): ThreadRowData => ({
	id: thread.messageId,
	accountId: thread.accountId,
	mailboxId: thread.mailboxId,
	threadId: thread.threadId,
	fromName: thread.fromName ?? thread.fromEmail ?? "Unknown",
	fromEmail: thread.fromEmail ?? "",
	subject: thread.subject ?? "(No subject)",
	snippet: thread.snippet ?? "",
	timeLabel: formatEmailDate(thread.sentDate),
	isRead: thread.isRead,
	hasAttachment: thread.hasAttachment,
	starred: thread.hasStars === true,
	trust: thread.senderTrust as SenderTrustLevel,
	category: toDisplayCategory(thread.category),
	messageCount,
	spam: spamRowMark(thread, junkMailboxIds),
	labels: thread.labels,
	...rowSettlement(thread),
});

const MessageListItemComponent = ({
	thread,
	mailboxId,
	junkMailboxIds,
	isSelected,
	isFocused,
	isTabStop,
	onFocusRow,
	isChecked,
	onToggleCheck,
	onRowSelect,
	messageCount,
	isMultiSelectMode,
	onLongPress,
	isDesktop,
	density,
	swipesFor,
}: MessageListItemProps) => {
	const openThread = useOpenThread();
	const { threadId, messageId } = thread;
	return (
		<MessageRow
			thread={threadToRowData(thread, junkMailboxIds, messageCount)}
			// A long press on a link raises the phone's own menu over the selection, so
			// below the desktop width the row is a button.
			link={isDesktop ? { mailboxId, threadId } : undefined}
			onClick={
				isDesktop ? undefined : () => openThread({ threadId, messageId })
			}
			swipesFor={swipesFor}
			inListbox
			active={isSelected}
			focused={isFocused}
			isTabStop={isTabStop}
			density={density}
			isDesktop={isDesktop}
			onFocusRow={onFocusRow}
			selection={{
				isChecked,
				onToggleCheck,
				onRowSelect,
				isMultiSelectMode,
				onLongPress,
			}}
		/>
	);
};

export const MessageListItem = memo(MessageListItemComponent);
