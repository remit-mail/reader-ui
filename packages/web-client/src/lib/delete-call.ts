import { messageBulkOperationsDeleteMessages } from "@remit/api-http-client/sdk.gen.ts";
import type { QueryClient } from "@tanstack/react-query";
import { readTrashByAccount } from "../hooks/useArchiveMailbox";
import {
	type BatchResult,
	type BulkActionTarget,
	takenOf,
} from "./bulk-actions";
import { sendMove } from "./move-call";
import { filedByPerson, forgetOpenedFolders } from "./opened-folders";

/**
 * One delete call. Every message in it shares its folder and `permanent`
 * (`chunkTargets`), so `row`, any one of them, speaks for all. The server leaves
 * mail alone that is in any other folder than the one it was deleted from, where
 * that is known.
 *
 * A delete that is sent again is a move to Trash where that is what it does: the
 * server refuses to delete mail that is in Trash already, but counts it as moved.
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
	const trash = readTrashByAccount(queryClient).get(row?.accountId ?? "");
	// Where the chosen Trash is gone, the server refuses the delete below, and the
	// app asks for a new one.
	if (
		row?.isRetry &&
		row.permanent === false &&
		trash?.mailboxId &&
		trash.source !== "Stale"
	)
		return sendMove(
			{
				messageIds,
				destinationMailboxId: trash.mailboxId,
				expectedMailboxId: row.mailboxId,
			},
			signal,
		);
	const { data } = await messageBulkOperationsDeleteMessages({
		body: {
			messageIds,
			permanent: row?.permanent,
			expectedMailboxId: row?.mailboxId,
		},
		signal,
		throwOnError: true,
	});
	forgetOpenedFolders(messageIds);
	if (trash?.mailboxId)
		filedByPerson(takenOf(messageIds, data), trash.mailboxId);
	return data;
};
