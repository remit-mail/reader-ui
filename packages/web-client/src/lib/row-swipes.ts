import type {
	RemitImapAccountResponse,
	RemitImapSidebarFolderRow,
} from "@remit/api-http-client/types.gen.ts";
import { type DeleteOutcomeInput, deleteOutcomeFor } from "./format";

export interface SwipedRow {
	accountId?: string;
	mailboxId?: string;
}

export interface RowSwipeInput extends Omit<DeleteOutcomeInput, "targets"> {
	row: SwipedRow;
	accounts: readonly RemitImapAccountResponse[];
	folders: readonly Pick<
		RemitImapSidebarFolderRow,
		"mailboxId" | "specialUse"
	>[];
	/**
	 * The list holds mail from every folder: Starred, a label or a search. Archived
	 * mail stays in it, and the server leaves out only a Trash folder that the mail
	 * server itself marks as one. A row may only swipe where it leaves the list.
	 */
	spansFolders: boolean;
}

export interface RowSwipeVerdict {
	trashes: boolean;
	/** The Archive folder a swipe files the row in, or none when it may not. */
	archiveMailboxId: string | undefined;
}

/**
 * What a swipe may do to a row: only what Undo brings back, so Trash only where
 * the delete moves the mail there without a question. Drafts are not mail to file.
 */
export const rowSwipeVerdict = ({
	row,
	accounts,
	folders,
	spansFolders,
	...trash
}: RowSwipeInput): RowSwipeVerdict => {
	const { accountId, mailboxId } = row;
	const appointments =
		accounts.find((account) => account.accountId === accountId)
			?.folderAppointments ?? [];
	if (!mailboxId) return { trashes: false, archiveMailboxId: undefined };

	const roles = appointments
		.filter((appointment) => appointment.mailboxId === mailboxId)
		.map(({ role }) => role);
	const trashId = accountId && trash.trashByAccount.get(accountId)?.mailboxId;
	const leavesForTrash =
		!spansFolders ||
		folders
			.find((folder) => folder.mailboxId === trashId)
			?.specialUse?.includes("Trash") === true;
	return {
		trashes:
			leavesForTrash &&
			!roles.includes("Drafts") &&
			deleteOutcomeFor({ targets: [{ accountId, mailboxId }], ...trash }) ===
				"trash",
		archiveMailboxId:
			!spansFolders && roles.every((role) => role === "Inbox")
				? appointments.find(({ role }) => role === "Archive")?.mailboxId
				: undefined,
	};
};
