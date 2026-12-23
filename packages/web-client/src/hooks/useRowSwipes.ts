import type { MailRowSwipesProps, ThreadRowData } from "@remit/ui";
import { useCallback } from "react";
import { useMailContext } from "../lib/mail-context";
import { type ListReach, rowSwipeVerdict } from "../lib/row-swipes";
import { useTrashByAccount } from "./useArchiveMailbox";
import type { OnDeleteMessages } from "./useDeleteMessages";
import type { useMoveMessages } from "./useMoveMessages";
import { useSidebar } from "./useSidebar";

/** The actions a row's two swipes run. A side that is left out doesn't move. */
export type RowSwipes = Pick<MailRowSwipesProps, "onTrash" | "onArchive">;

interface UseRowSwipesOptions {
	reach: ListReach;
	onDeleteMessages: OnDeleteMessages;
	onMoveMessages: ReturnType<typeof useMoveMessages>["moveMessages"];
}

/** Answers for any row of a list what swiping it does. */
export const useRowSwipes = ({
	reach,
	onDeleteMessages,
	onMoveMessages,
}: UseRowSwipesOptions): ((row: ThreadRowData) => RowSwipes) => {
	const { accounts } = useMailContext();
	const { folders } = useSidebar();
	const { trashByAccount, hasAppointments, isError } = useTrashByAccount();

	return useCallback(
		(row) => {
			const { id, accountId, mailboxId } = row;
			if (!accountId || !mailboxId) return {};
			const { trashes, archiveMailboxId } = rowSwipeVerdict({
				row,
				accounts,
				folders,
				reach,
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
					? () =>
							onMoveMessages([{ id, mailboxId }], archiveMailboxId, mailboxId)
					: undefined,
			};
		},
		[
			accounts,
			folders,
			reach,
			trashByAccount,
			hasAppointments,
			isError,
			onDeleteMessages,
			onMoveMessages,
		],
	);
};
