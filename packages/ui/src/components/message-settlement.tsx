import type { ReactNode } from "react";
import { CloudOff } from "../icons.js";
import { cn } from "../lib/cn.js";
import { FailureAlert } from "./failure-alert.js";
import { Badge } from "./reui/badge.js";
import { Button } from "./ui/button.js";

/**
 * What a message row can prove from the wire about a mutation that gave up: the
 * operation it gave up on, and nothing else. `abandonedMutationOf` in
 * @remit/data-ports owns which values prove it and enumerates the give-ups it
 * cannot see.
 *
 * One member per operation the user can watch fail, because naming the wrong
 * one is worse than naming none: a move that handed back used to render the
 * delete copy, under a button that deleted the message (issue #1229). A copy
 * that gave up has no member — its row is `deleted`, so no listing carries it.
 */
export type RowSettlement = "delete_failed" | "move_failed";

export const messageSettlementCopy = {
	delete_failed: {
		label: "Not deleted",
		title: "This message was not deleted",
		detail:
			"It had moved, the mail server did not delete it, or Remit was not sure it was the right message. Check which folder it is in and delete it again. If it is in Trash and keeps coming back, Empty Trash can erase it, along with everything else in there.",
		retryLabel: "Delete again",
		retryPendingLabel: "Deleting…",
	},
	move_failed: {
		label: "Not moved",
		title: "This message was not moved",
		detail:
			"Remit filed it here first, then could not finish the move on the mail server and stopped trying. The message is back in this folder because that is where the server still has it. The folder you picked is not recorded, so moving it again means choosing one.",
		retryLabel: "Move again",
		retryPendingLabel: "Moving…",
	},
} as const;

export interface MessageSettlementBadgeProps {
	settlement: RowSettlement;
	className?: string;
}

/**
 * List-row chip. Carries no action — a row is a link or a button and may not
 * nest one. The statement and the way out live on the open message, in
 * {@link MessageSettlementNotice}.
 */
export function MessageSettlementBadge({
	settlement,
	className,
}: MessageSettlementBadgeProps) {
	const copy = messageSettlementCopy[settlement];
	return (
		<Badge
			variant="destructive-light"
			className={cn("shrink-0", className)}
			title={copy.title}
			data-settlement={settlement}
		>
			<CloudOff className="size-3 shrink-0" aria-hidden />
			<span>{copy.label}</span>
		</Badge>
	);
}

export interface MessageSettlementNoticeProps {
	settlement: RowSettlement;
	/**
	 * Repeats the operation that failed, and only that one. For a delete that
	 * is the ordinary delete endpoint, which accepts this row: the give-up put
	 * `status` back to `active`, so the placement guard passes it through.
	 * Omit where the retry needs input from the user, and pass {@link action}
	 * instead.
	 */
	onRetry?: () => void;
	/**
	 * The retry, where repeating the operation needs the user to say more than
	 * "again" — a move has to be told which folder, because the destination the
	 * give-up discarded is not on the row. Rendered in place of the button.
	 */
	action?: ReactNode;
	retryPending?: boolean;
	/** Prefilled issue link, for a retry that keeps failing. */
	reportHref?: string;
	className?: string;
}

/**
 * Reading-pane notice for a mutation that gave up: which operation failed,
 * where the message actually is, and the two ways out — repeat that same
 * operation, or report it.
 */
export function MessageSettlementNotice({
	settlement,
	onRetry,
	action,
	retryPending,
	reportHref,
	className,
}: MessageSettlementNoticeProps) {
	const copy = messageSettlementCopy[settlement];
	return (
		<FailureAlert
			title={copy.title}
			error={copy.detail}
			reportHref={reportHref}
			data-testid="message-settlement-notice"
			data-settlement={settlement}
			className={className}
		>
			{action}
			{onRetry && (
				<Button
					size="sm"
					variant="secondary"
					onClick={onRetry}
					disabled={retryPending}
				>
					{retryPending ? copy.retryPendingLabel : copy.retryLabel}
				</Button>
			)}
		</FailureAlert>
	);
}
