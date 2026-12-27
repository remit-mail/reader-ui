import { outboxOperationsListOutboxMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { outboxDetailOperationsSendOutboxMessage } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	reportedDetail,
	sendFailedDetail,
} from "../components/compose/draft-failure-copy";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { isBeingSaved, openedDrafts } from "../lib/open-draft";
import { ChangedElsewhereError, readMail } from "./useSaveDraft";

/**
 * Sends mails that weren't sent again, one after the other. It is busy until the
 * Outbox is read again, so a second press finds what the first one did. Remit
 * refuses a mail that may have arrived meanwhile.
 */
export const useSendAgain = () => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	return useMutation({
		// Offline it fails at once and says so, where a paused send goes out later.
		networkMode: "always",
		mutationFn: async (mails: readonly RemitImapOutboxMessageResponse[]) => {
			for (const { outboxMessageId } of mails) {
				// An edit made a draft of it, and nobody pressed Send on that text.
				const { status } = await readMail(outboxMessageId);
				// The composer beside the list can be about to save one.
				const isBeingEdited = openedDrafts(
					({ id }) => id === outboxMessageId,
				).some(isBeingSaved);
				if (status === "draft" || isBeingEdited)
					throw new ChangedElsewhereError();
				await outboxDetailOperationsSendOutboxMessage({
					path: { outboxMessageId },
					query: { mayHaveArrived: false },
					throwOnError: true,
				});
			}
		},
		onError: (error) => {
			pushError({
				title: "Couldn't send message",
				detail: sendFailedDetail(error),
				reportDetail: reportedDetail(error),
				error,
			});
		},
		onSettled: () =>
			queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesQueryKey(),
			}),
	});
};
