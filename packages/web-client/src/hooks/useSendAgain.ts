import {
	outboxDetailOperationsSendOutboxMessageMutation,
	outboxOperationsListOutboxMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	reportedDetail,
	sendFailedDetail,
} from "../components/compose/draft-failure-copy";
import { useErrorBanners } from "../components/ui/error-banner-context";

/**
 * Sends mails that weren't sent again, one after the other. It is busy until the
 * Outbox is read again, so a second press finds what the first one did. Remit
 * refuses a mail that may have arrived meanwhile.
 */
export const useSendAgain = () => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const send = useMutation(outboxDetailOperationsSendOutboxMessageMutation());
	return useMutation({
		mutationFn: async (mails: readonly RemitImapOutboxMessageResponse[]) => {
			for (const { outboxMessageId } of mails)
				await send.mutateAsync({
					path: { outboxMessageId },
					query: { mayHaveArrived: false },
				});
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
