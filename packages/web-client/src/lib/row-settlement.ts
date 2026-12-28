import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { MessageMutation } from "@remit/domain-enums";
import type { ThreadRowData } from "@remit/ui";

/** What the app says beside a mail whose move or delete was not made. */
export const rowSettlement = (
	thread: Pick<RemitImapThreadMessageResponse, "abandonedMutation">,
): Pick<ThreadRowData, "settlement"> => {
	switch (thread.abandonedMutation) {
		case MessageMutation.delete:
			return { settlement: "delete_failed" };
		case MessageMutation.move:
			return { settlement: "move_failed" };
		default:
			return {};
	}
};
