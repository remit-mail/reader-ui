import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { abandonedMutationOf } from "@remit/data-ports/message-settlement";
import { MessageMutation } from "@remit/domain-enums";
import type { ThreadRowData } from "@remit/ui";

/**
 * The row treatment for a message whose mutation Remit gave up on (issue
 * #1002). The client decides nothing: `abandonedMutationOf` owns which values
 * prove a terminal give-up and which operation it was. Any other row (settled,
 * mid-retry, or in flight) carries no key at all.
 */
export const rowSettlement = (
	thread: Pick<
		RemitImapThreadMessageResponse,
		"status" | "syncStatus" | "abandonedMutation"
	>,
): Pick<ThreadRowData, "settlement"> => {
	switch (abandonedMutationOf(thread)) {
		case MessageMutation.delete:
			return { settlement: "delete_failed" };
		case MessageMutation.move:
			return { settlement: "move_failed" };
		default:
			return {};
	}
};
