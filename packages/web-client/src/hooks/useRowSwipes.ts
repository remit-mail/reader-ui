import type { MailRowSwipesProps, ThreadRowData } from "@remit/ui";
import { useCallback } from "react";
import { useMailContext } from "../lib/mail-context";
import { rowSwipeVerdict } from "../lib/row-swipes";
import { useTrashByAccount } from "./useArchiveMailbox";
import type { OnDeleteTargets } from "./useDeleteMessages";
import type { useMoveMessages } from "./useMoveMessages";

/** The actions a row's two swipes run. A side that is left out doesn't move. */
export type RowSwipes = Pick<MailRowSwipesProps, "onTrash" | "onArchive">;

interface UseRowSwipesOptions {
	/** Off for Starred and labels, which archiving would not take the row out of. */
	archives: boolean;
	onDeleteMessages: OnDeleteTargets;
	onMoveMessages: ReturnType<typeof useMoveMessages>["moveMessages"];
}

/** Answers for any row of a list what swiping it does. */
export const useRowSwipes = ({
	archives,
	onDeleteMessages,
	onMoveMessages,
}: UseRowSwipesOptions): ((row: ThreadRowData) => RowSwipes) => {
	const { accounts } = useMailContext();
	const { trashByAccount, hasAppointments, isError } = useTrashByAccount();

	return useCallback(
		(row) => {
			const { id, accountId, mailboxId } = row;
			if (!accountId || !mailboxId) return {};
			const { trashes, archiveMailboxId } = rowSwipeVerdict({
				row,
				accounts,
				archives,
				trashByAccount,
				hasAppointments,
				isError,
			});
			return {
				onTrash: trashes
					? () =>
							onDeleteMessages([{ id, accountId, mailboxId, permanent: false }])
					: undefined,
				onArchive: archiveMailboxId
					? () => onMoveMessages([{ id, mailboxId }], archiveMailboxId)
					: undefined,
			};
		},
		[
			accounts,
			archives,
			trashByAccount,
			hasAppointments,
			isError,
			onDeleteMessages,
			onMoveMessages,
		],
	);
};
