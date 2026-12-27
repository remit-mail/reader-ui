import { messageBulkOperationsMoveMessages } from "@remit/api-http-client/sdk.gen.ts";
import { type BatchResult, takenOf } from "./bulk-actions";
import { filedByPerson, forgetOpenedFolders } from "./opened-folders";

interface MoveCall {
	messageIds: string[];
	destinationMailboxId: string;
	/** The folder the mail was in. The server leaves mail alone that has left it. */
	expectedMailboxId: string | undefined;
}

/** One move call. */
export const sendMove = async (
	body: MoveCall,
	signal?: AbortSignal,
): Promise<BatchResult> => {
	const { data } = await messageBulkOperationsMoveMessages({
		body,
		signal,
		throwOnError: true,
	});
	forgetOpenedFolders(body.messageIds);
	filedByPerson(takenOf(body.messageIds, data), body.destinationMailboxId);
	return data;
};
