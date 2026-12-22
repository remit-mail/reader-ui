import type { ReactNode } from "react";
import {
	Forward,
	Mail,
	MailOpen,
	Reply,
	ReplyAll,
	Star,
	Trash,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import { PopoverMenu, type PopoverMenuItem } from "./popover-menu.js";
import { Button } from "./ui/button.js";

export type MobileMessageAction =
	| "reply"
	| "replyAll"
	| "forward"
	| "star"
	| "delete"
	| "toggleRead";

export interface MobileMessageActionBarProps {
	/** Whether a message is open. Gates the verbs (never disables). */
	hasThread: boolean;
	/* ---- Reply verbs ----
	 * Per-message: replying targets the message this bar belongs to. */
	onReply?: () => void;
	onReplyAll?: () => void;
	onForward?: () => void;
	isStarred?: boolean;
	onToggleStar?: () => void;
	onDelete?: () => void;
	isRead?: boolean;
	onToggleRead?: () => void;
	/**
	 * Move-to-folder trigger. The kit owns the bar layout; the app supplies the
	 * picker trigger so the kit needn't depend on folder data. Sized to match the
	 * bar's touch buttons by the caller.
	 */
	moveSlot?: ReactNode;
	/** Extra overflow rows appended after mark read/unread. */
	overflowItems?: PopoverMenuItem[];
	/** Fired when a verb is pressed with no message open, so the host can explain. */
	onUnavailable?: (action: MobileMessageAction) => void;
	/** One-line inline notice rendered under the bar when no message is open. */
	unavailableHint?: ReactNode;
	className?: string;
}

const TOUCH = "size-11";

/**
 * The per-message action bar for the narrow-width (single-pane) reading view.
 * It belongs to one expanded message and owns that message's verbs — reply /
 * reply-all / forward on the left, then star, move, delete and the overflow
 * (mark read/unread) on the right — so reply targets this message and nothing
 * repeats it. Intelligence is not here: it lives once in the top app bar and
 * reflects the active message. No archive either — Remit is IMAP-backed and
 * IMAP has no archive concept. Built from the kit `Button`, `PopoverMenu` and a
 * caller-supplied `moveSlot`.
 *
 * One rule for what the bar shows, both halves of it: a verb the host has left
 * unhandled is not part of this surface and is not offered, and a verb the host
 * owns stays pressable with no message open and explains itself through
 * `onUnavailable` rather than greying out. What the bar never does is render a
 * control that answers nothing.
 */
export function MobileMessageActionBar({
	hasThread,
	onReply,
	onReplyAll,
	onForward,
	isStarred,
	onToggleStar,
	onDelete,
	isRead,
	onToggleRead,
	moveSlot,
	overflowItems = [],
	onUnavailable,
	unavailableHint,
	className,
}: MobileMessageActionBarProps) {
	const act = (action: MobileMessageAction, handler?: () => void) => () => {
		if (!hasThread) {
			onUnavailable?.(action);
			return;
		}
		handler?.();
	};

	const readItem: PopoverMenuItem[] = onToggleRead
		? [
				{
					key: "toggle-read",
					label: isRead ? "Mark as unread" : "Mark as read",
					icon: isRead ? (
						<Mail className="size-4" />
					) : (
						<MailOpen className="size-4" />
					),
					onSelect: act("toggleRead", onToggleRead),
				},
			]
		: [];

	return (
		<div className={cn("relative", className)}>
			<div className="flex h-12 shrink-0 items-center gap-0.5 bg-background px-1">
				{onReply && (
					<Button
						variant="ghost"
						size="icon-lg"
						onClick={act("reply", onReply)}
						aria-label="Reply"
						title="Reply"
						className={TOUCH}
					>
						<Reply className="size-5" />
					</Button>
				)}
				{onReplyAll && (
					<Button
						variant="ghost"
						size="icon-lg"
						onClick={act("replyAll", onReplyAll)}
						aria-label="Reply all"
						title="Reply all"
						className={TOUCH}
					>
						<ReplyAll className="size-5" />
					</Button>
				)}
				{onForward && (
					<Button
						variant="ghost"
						size="icon-lg"
						onClick={act("forward", onForward)}
						aria-label="Forward"
						title="Forward"
						className={TOUCH}
					>
						<Forward className="size-5" />
					</Button>
				)}
				<div className="flex-1" />
				{onToggleStar && (
					<Button
						variant="ghost"
						size="icon-lg"
						onClick={act("star", onToggleStar)}
						aria-label={isStarred ? "Unstar" : "Star"}
						aria-pressed={isStarred}
						title={isStarred ? "Unstar" : "Star"}
						className={TOUCH}
					>
						<Star
							className={cn("size-5", isStarred && "fill-warning text-warning")}
						/>
					</Button>
				)}
				{moveSlot}
				{onDelete && (
					<Button
						variant="ghost"
						size="icon-lg"
						onClick={act("delete", onDelete)}
						aria-label="Move to Trash"
						title="Move to Trash"
						className={TOUCH}
					>
						<Trash className="size-5" />
					</Button>
				)}
				<PopoverMenu
					triggerLabel="More actions"
					items={[...readItem, ...overflowItems]}
				/>
			</div>
			{!hasThread && unavailableHint && (
				// biome-ignore lint/a11y/useSemanticElements: <p> with role="status" preserves block layout; <output> is inline
				<p role="status" className="bg-muted px-3 py-1 text-xs text-faint">
					{unavailableHint}
				</p>
			)}
		</div>
	);
}
