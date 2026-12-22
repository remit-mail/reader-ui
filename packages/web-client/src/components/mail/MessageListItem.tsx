/**
 * MessageListItem — the mailbox list's adapter onto the shared `MessageRow`.
 *
 * It maps an API thread to the row's `ThreadRowData` shape and supplies what only
 * the mailbox list has: rows that are links on desktop, and rows that swipe
 * below it. Everything else lives in `MessageRow`, which the unified inbox and
 * Flagged render too.
 */
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";

import {
	type Density,
	type SelectionModifiers,
	type SenderTrustLevel,
	SwipeableRow,
	type ThreadRowData,
} from "@remit/ui";
import { Mail, MailOpen, Trash } from "@remit/ui/icons";
import { memo } from "react";
import { toDisplayCategory } from "../../lib/display-category";
import { formatEmailDate } from "../../lib/format";
import { rowSettlement } from "../../lib/row-settlement";
import { spamRowMark } from "../../lib/spam";
import { useOpenThread } from "../../routing";
import { MessageRow } from "./MessageRow";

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
	onDelete: (messageId: string) => void;
	onToggleRead: (messageId: string, currentIsRead: boolean) => void;
	isDesktop: boolean;
	density?: Density;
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
	onDelete,
	onToggleRead,
	isDesktop,
	density,
}: MessageListItemProps) => {
	const openThread = useOpenThread();
	const { messageId, threadId, isRead } = thread;

	const row = (
		<MessageRow
			thread={threadToRowData(thread, junkMailboxIds, messageCount)}
			// A link would answer a long press with the browser's own menu, so a
			// finger gets a button.
			link={isDesktop ? { mailboxId, threadId } : undefined}
			onClick={
				isDesktop ? undefined : () => openThread({ threadId, messageId })
			}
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
	if (isDesktop) return row;

	return (
		<SwipeableRow
			leading={
				isMultiSelectMode
					? undefined
					: {
							label: isRead ? "Mark unread" : "Mark read",
							icon: isRead ? Mail : MailOpen,
							onAct: () => {
								navigator.vibrate?.(10);
								onToggleRead(messageId, isRead);
							},
						}
			}
			trailing={
				isMultiSelectMode
					? undefined
					: {
							label: "Delete",
							icon: Trash,
							destructive: true,
							onAct: () => {
								navigator.vibrate?.(10);
								onDelete(messageId);
							},
						}
			}
		>
			{row}
		</SwipeableRow>
	);
};

export const MessageListItem = memo(MessageListItemComponent);
