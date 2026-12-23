import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { type DeleteOutcomeInput, deleteOutcomeFor } from "./format";

export interface SwipedRow {
	accountId?: string;
	mailboxId?: string;
}

export interface RowSwipeInput extends Omit<DeleteOutcomeInput, "targets"> {
	row: SwipedRow;
	accounts: readonly RemitImapAccountResponse[];
	/** Off for Starred and labels, which archiving would not take the row out of. */
	archives: boolean;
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
	archives,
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
	return {
		trashes:
			!roles.includes("Drafts") &&
			deleteOutcomeFor({ targets: [{ accountId, mailboxId }], ...trash }) ===
				"trash",
		archiveMailboxId:
			archives && roles.every((role) => role === "Inbox")
				? appointments.find(({ role }) => role === "Archive")?.mailboxId
				: undefined,
	};
};
