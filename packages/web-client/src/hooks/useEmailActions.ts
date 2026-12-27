import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { resolveSpamAction } from "../components/mail/IntelligencePane";
import { buildMailboxRoleMap } from "../lib/folder-roles";
import { asOpened } from "../lib/opened-folders";
import { useFolderAppointments } from "./useArchiveMailbox";
import { useDeleteMessages } from "./useDeleteMessages";
import { useMailboxAccount } from "./useMailboxAccount";
import { useToggleReadFor } from "./useMarkAsRead";
import { useMoveMessages } from "./useMoveMessages";
import { useReportSpam } from "./useReportSpam";

/**
 * What the phone's bar and its drawer can do with one email. It acts on that
 * email alone, never on the rest of its conversation. `onRemoved` hears which
 * email left its folder.
 */
export const useEmailActions = (
	email: RemitImapThreadMessageResponse,
	onRemoved: (messageIds: string[]) => void,
) => {
	const { messageId, mailboxId, threadId } = email;
	const { accountId: mailboxAccountId } = useMailboxAccount(
		email.accountId ? undefined : mailboxId,
	);
	const accountId = email.accountId ?? mailboxAccountId;
	const appointments = useFolderAppointments(accountId);
	const role = buildMailboxRoleMap(appointments).get(mailboxId);
	const archiveId = appointments.find(
		(appointment) => appointment.role === "Archive",
	)?.mailboxId;

	const placement = {
		mailboxId,
		threadId,
		onAfterOptimisticRemove: onRemoved,
	};
	const { deleteMessages } = useDeleteMessages(placement);
	const { moveMessages } = useMoveMessages(placement);
	const { reportSpam, notSpam, moveOutOfSpam } = useReportSpam(placement);
	const { toggleReadFor } = useToggleReadFor({ mailboxId, threadId });

	const move = (destinationId: string) =>
		moveMessages([asOpened(email)], destinationId);
	const spamAction = resolveSpamAction(email, role === "junk");
	const spam = { reportSpam, undoSpamReport: notSpam, notSpam: moveOutOfSpam };

	return {
		accountId,
		// Mail that was opened elsewhere and is in Trash by now is not erased.
		inTrash: role === "trash" && asOpened(email).firstSeenIn === mailboxId,
		trash: () => {
			const opened = asOpened(email);
			void deleteMessages([
				{
					id: messageId,
					mailboxId,
					accountId,
					seenIn: opened.mailboxId,
					firstSeenIn: opened.firstSeenIn,
				},
			]);
		},
		archiveOff:
			role === "archive"
				? ("Archived" as const)
				: archiveId
					? undefined
					: ("No archive" as const),
		archive: () => {
			if (archiveId) move(archiveId);
		},
		move,
		inSpam: spamAction !== "reportSpam",
		toggleSpam: () => spam[spamAction]([messageId]),
		toggleRead: () => toggleReadFor([messageId], !email.isRead),
	};
};
