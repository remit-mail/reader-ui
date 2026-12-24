import { messageBulkOperationsUpdateMessageLabelsMutation } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import {
	bulkActionFailureTitle,
	callFailureBanner,
} from "../lib/bulk-action-copy";
import { runChunkedMutation } from "../lib/bulk-actions";
import { invalidateSidebar } from "../lib/sidebar";
import {
	invalidateThreadListQueries,
	threadListCacheKeys,
} from "../lib/thread-list-cache";

/**
 * Applies a label to the ticked rows of a mailbox (issue #26, RFC 034 recap). No
 * optimistic patch: a label is metadata on the row, not something that removes it
 * from the current view, so settling on the server response and invalidating is
 * enough — unlike a move or delete, which the row leaves immediately. A whole
 * search is a bulk run instead (`BulkRunProvider`), with progress and Stop.
 */
export const useApplyLabel = ({ mailboxId }: { mailboxId: string }) => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();

	const { mutateAsync } = useMutation({
		...messageBulkOperationsUpdateMessageLabelsMutation(),
		onSettled: () => {
			invalidateThreadListQueries(
				queryClient,
				threadListCacheKeys([mailboxId]),
			);
		},
	});

	return useCallback(
		async (messageIds: string[], labelId: string) => {
			const { done, error, unconfirmed } = await runChunkedMutation(
				messageIds,
				(chunk) =>
					mutateAsync({
						body: { messageIds: chunk, labelId, action: "Apply" },
					}),
			);
			if (error !== undefined)
				pushError({
					...callFailureBanner(error),
					title: bulkActionFailureTitle(
						"label",
						done,
						messageIds.length,
						unconfirmed,
					),
				});
			void invalidateSidebar(queryClient);
		},
		[mutateAsync, pushError, queryClient],
	);
};
