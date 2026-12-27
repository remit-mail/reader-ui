import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { abandonedMutationOf } from "@remit/data-ports/message-settlement";
import { MessageMutation } from "@remit/domain-enums";
import { MessageSettlementNotice, messageSettlementCopy } from "@remit/ui";
import { useCallback, useMemo } from "react";
import { useCloseRemovedThread } from "../../hooks/useCloseRemovedThread";
import { useDeleteMessages } from "../../hooks/useDeleteMessages";
import { useMailboxAccount } from "../../hooks/useMailboxAccount";
import { useMoveMessages } from "../../hooks/useMoveMessages";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import { asOpened } from "../../lib/opened-folders";
import { useOpenThreadPath } from "../../routing";
import { MoveToTrigger } from "./MoveToTrigger";

/**
 * States, on the open message, that Remit gave up on a mutation (issue #1002) —
 * the failure the list can only chip — and offers the way out for THAT
 * mutation, never a different one (issue #1229).
 *
 * A delete retries through the ordinary delete endpoint: giving up put `status`
 * back to `active`, so `settledPlacement` passes the row through and
 * `POST /messages/delete` re-drives it against the folder the server actually
 * holds it in. A move cannot retry that way — the destination the give-up
 * discarded is on no row — so its retry is the same folder picker every other
 * move goes through, which asks for one. Every other give-up gets no treatment;
 * `abandonedMutationOf` says which and why.
 *
 * The picker needs an account to scope its folder list to, and the caller's
 * `accountId` is absent on every row that came from a per-mailbox endpoint and
 * for as long as the conversation's own lookup is in flight. It is resolved
 * from the row's mailbox here rather than left out, because a notice that names
 * a failure and offers no way to undo it is the same defect as one that offers
 * the wrong way (#1229) — the resolver is the one `MessageActionMenu` already
 * uses for exactly this.
 */
export function MessageSettlementAlert({
	threadMessage,
	accountId,
	className,
}: {
	threadMessage: RemitImapThreadMessageResponse;
	accountId: string | undefined;
	className?: string;
}) {
	const abandoned = abandonedMutationOf(threadMessage);
	const settlement =
		abandoned === MessageMutation.delete
			? ("delete_failed" as const)
			: abandoned === MessageMutation.move
				? ("move_failed" as const)
				: undefined;

	// Only a mutation that gave up, and only where the caller has no account of its
	// own, has anything to resolve — so every other row subscribes to nothing.
	// Asking unconditionally would pull `/config` and every account's mailbox
	// list into each expanded message, for a case almost none of them are.
	const { accountId: mailboxAccountId } = useMailboxAccount(
		settlement !== undefined && !accountId && !threadMessage.accountId
			? threadMessage.mailboxId
			: undefined,
	);
	const scopedAccountId =
		accountId ?? threadMessage.accountId ?? mailboxAccountId;

	const closeIfRemoved = useCloseRemovedThread(useOpenThreadPath()?.messageId);
	const { deleteMessages, isPending: isDeleting } = useDeleteMessages({
		mailboxId: threadMessage.mailboxId,
		threadId: threadMessage.threadId,
		onAfterOptimisticRemove: closeIfRemoved,
	});
	const { moveMessages, isPending: isMoving } = useMoveMessages({
		mailboxId: threadMessage.mailboxId,
		threadId: threadMessage.threadId,
	});

	const onDeleteAgain = useCallback(() => {
		void deleteMessages([
			{
				id: threadMessage.messageId,
				mailboxId: threadMessage.mailboxId,
				accountId: scopedAccountId,
				firstSeenIn: asOpened(threadMessage).firstSeenIn,
			},
		]);
	}, [deleteMessages, threadMessage, scopedAccountId]);

	const onMoveAgain = useCallback(
		(destinationMailboxId: string) => {
			moveMessages(
				[{ id: threadMessage.messageId, mailboxId: threadMessage.mailboxId }],
				destinationMailboxId,
			);
		},
		[moveMessages, threadMessage.messageId, threadMessage.mailboxId],
	);

	const reportHref = useMemo(
		() =>
			settlement
				? buildGitHubIssueUrl(
						buildBugReportContext({
							title: messageSettlementCopy[settlement].title,
							errorMessage: `Message ${threadMessage.messageId}: status=${threadMessage.status} syncStatus=${threadMessage.syncStatus} abandonedMutation=${threadMessage.abandonedMutation}`,
						}),
					)
				: undefined,
		[
			settlement,
			threadMessage.messageId,
			threadMessage.status,
			threadMessage.syncStatus,
			threadMessage.abandonedMutation,
		],
	);

	if (!settlement) return null;

	return (
		<MessageSettlementNotice
			settlement={settlement}
			onRetry={settlement === "delete_failed" ? onDeleteAgain : undefined}
			action={
				settlement === "move_failed" && scopedAccountId ? (
					<MoveToTrigger
						accountId={scopedAccountId}
						currentMailboxId={threadMessage.mailboxId}
						onMove={onMoveAgain}
						disabled={isMoving}
						variant="compact"
						label={messageSettlementCopy.move_failed.retryLabel}
					/>
				) : undefined
			}
			retryPending={settlement === "delete_failed" ? isDeleting : isMoving}
			reportHref={reportHref}
			className={className}
		/>
	);
}
