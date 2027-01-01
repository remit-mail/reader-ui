import type {
	RemitImapAccountResponse,
	RemitImapSidebarFolderRow,
} from "@remit/api-http-client/types.gen.ts";
import { type DeleteOutcomeInput, deleteOutcomeFor } from "./format";

export interface SwipedRow {
	accountId?: string;
	mailboxId?: string;
}

/**
 * Where a list's rows come from. In a "folder" list a row leaves once it moves.
 * A "starred" or "search" list holds mail from every folder but a few: archived
 * mail stays in it, and the server decides which Trash folders it leaves out.
 */
export type ListReach = "folder" | "starred" | "search";

type Folder = Pick<
	RemitImapSidebarFolderRow,
	"mailboxId" | "specialUse" | "fullPath"
>;

export interface RowSwipeInput extends Omit<DeleteOutcomeInput, "targets"> {
	row: SwipedRow;
	accounts: readonly RemitImapAccountResponse[];
	folders: readonly Folder[];
	reach: ListReach;
}

export interface RowSwipeVerdict {
	trashes: boolean;
	/** The Archive folder a swipe files the row in, or none when it may not. */
	archiveMailboxId: string | undefined;
}

/** Reader's own rule: Gmail's Trash counts by its path in a search, not in Starred. */
const leavesOut = (reach: ListReach, trash: Folder | undefined): boolean =>
	reach === "folder" ||
	trash?.specialUse?.includes("Trash") === true ||
	(reach === "search" && trash?.fullPath.toLowerCase() === "[gmail]/trash");

/**
 * What a swipe may do to a row: only what takes it out of the list, and never
 * what erases mail for good. So Trash only where the delete moves the mail there
 * without a question. Drafts are not mail to file.
 */
export const rowSwipeVerdict = ({
	row,
	accounts,
	folders,
	reach,
	...trash
}: RowSwipeInput): RowSwipeVerdict => {
	const { accountId, mailboxId } = row;
	const account = accounts.find((one) => one.accountId === accountId);
	const appointments = account?.folderAppointments ?? [];
	if (!mailboxId) return { trashes: false, archiveMailboxId: undefined };

	const roles = appointments
		.filter((appointment) => appointment.mailboxId === mailboxId)
		.map(({ role }) => role);
	const trashId = accountId && trash.trashByAccount.get(accountId)?.mailboxId;
	const outcome = deleteOutcomeFor({
		targets: [{ accountId, mailboxId }],
		...trash,
	});
	// Settings without `lastSyncAt` were read before the first look for folders was
	// done, and the mail can be on screen before the next ones. The server knows the
	// Trash by then, and a swipe asks it to move mail there, never to erase it.
	const isTrashYetToCome =
		outcome === "noTrash" && account?.lastSyncAt === undefined;
	return {
		trashes:
			leavesOut(
				reach,
				folders.find((folder) => folder.mailboxId === trashId),
			) &&
			!roles.includes("Drafts") &&
			(outcome === "trash" || isTrashYetToCome),
		archiveMailboxId:
			reach === "folder" && roles.every((role) => role === "Inbox")
				? appointments.find(({ role }) => role === "Archive")?.mailboxId
				: undefined,
	};
};
