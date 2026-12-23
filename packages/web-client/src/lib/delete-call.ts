import {
	messageBulkOperationsDeleteMessages,
	messageBulkOperationsMoveMessages,
} from "@remit/api-http-client/sdk.gen.ts";
import type { QueryClient } from "@tanstack/react-query";
import { readTrashByAccount } from "../hooks/useArchiveMailbox";
import {
	type BatchResult,
	type BulkActionTarget,
	deleteBody,
} from "./bulk-actions";

/**
 * One delete call. The server refuses mail that already is in Trash, also when an
 * earlier delete put it there and only its answer was lost. A move to Trash counts
 * that mail as moved, so it tells what is really left. It erases nothing, and it
 * leaves mail alone that is in any other folder than the one it was deleted from.
 */
export const sendDelete = async (
	queryClient: QueryClient,
	messageIds: string[],
	row:
		| (Pick<BulkActionTarget, "mailboxId" | "permanent"> &
				Partial<Pick<BulkActionTarget, "accountId">>)
		| undefined,
	signal?: AbortSignal,
): Promise<BatchResult> => {
	const { data } = await messageBulkOperationsDeleteMessages({
		body: deleteBody(messageIds, row),
		signal,
		throwOnError: true,
	});
	if (!data.failureCount || row?.permanent !== false) return data;
	const trash =
		row.accountId &&
		readTrashByAccount(queryClient).get(row.accountId)?.mailboxId;
	if (!trash) return data;
	const moved = await messageBulkOperationsMoveMessages({
		body: {
			messageIds,
			destinationMailboxId: trash,
			expectedMailboxId: row.mailboxId,
		},
		signal,
		throwOnError: true,
	});
	return moved.data;
};
