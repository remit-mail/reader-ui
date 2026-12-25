import { messageBulkOperationsDeleteMessages } from "@remit/api-http-client/sdk.gen.ts";
import type { QueryClient } from "@tanstack/react-query";
import { readTrashByAccount } from "../hooks/useArchiveMailbox";
import {
	type BatchResult,
	type BulkActionTarget,
	deleteBody,
} from "./bulk-actions";
import { sendMove } from "./move-call";
import { forgetOpenedFolders } from "./opened-folders";

/**
 * One delete call. A delete that is sent again is a move to Trash where that is
 * what it does: the server refuses to delete mail that is in Trash already, but
 * counts it as moved. The move leaves mail alone that is in any other folder than
 * the one it was deleted from, where that is known.
 */
export const sendDelete = async (
	queryClient: QueryClient,
	messageIds: string[],
	row:
		| (Pick<BulkActionTarget, "permanent" | "isRetry"> &
				Partial<Pick<BulkActionTarget, "accountId" | "mailboxId">>)
		| undefined,
	signal?: AbortSignal,
): Promise<BatchResult> => {
	const trash =
		row?.isRetry && row.permanent === false && row.accountId
			? readTrashByAccount(queryClient).get(row.accountId)
			: undefined;
	// Where the chosen Trash is gone, the server refuses the delete below, and the
	// app asks for a new one.
	if (row && trash?.mailboxId && trash.source !== "Stale")
		return sendMove(
			{
				messageIds,
				destinationMailboxId: trash.mailboxId,
				expectedMailboxId: row.mailboxId,
			},
			signal,
		);
	const { data } = await messageBulkOperationsDeleteMessages({
		body: deleteBody(messageIds, row),
		signal,
		throwOnError: true,
	});
	forgetOpenedFolders(messageIds);
	return data;
};
