import {
	messageBulkOperationsUpdateMessageLabelsMutation,
	threadDetailOperationsListThreadMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapLabelAction,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { runChunkedMutation } from "../lib/bulk-actions";
import { invalidateSidebar } from "../lib/sidebar";
import {
	invalidateThreadListQueries,
	threadListCacheKeys,
} from "../lib/thread-list-cache";
import { resolveMailboxesForMessages } from "./useMarkAsRead";

/**
 * Apply or remove a label on a "just these" selection (issue #26, RFC 034
 * recap). No optimistic patch: a label is metadata on the row, not something
 * that removes it from the current view, so settling on the server response
 * and invalidating is enough — unlike a move or delete, which the row leaves
 * immediately.
 */
export const useApplyLabel = (options: {
	mailboxId: string;
	/** The open conversation, whose own copy of the messages then refreshes too. */
	threadId?: string;
	/** The threads the selection may span, for resolving which mailbox lists to invalidate. */
	messages?: RemitImapThreadMessageResponse[];
}) => {
	const { mailboxId, threadId, messages } = options;
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();

	const { mutateAsync, isPending } = useMutation({
		...messageBulkOperationsUpdateMessageLabelsMutation(),
		onError: (error, variables) => {
			pushError({
				title:
					variables.body.action === "Remove"
						? "Couldn't remove label"
						: "Couldn't apply label",
				detail: formatErrorDetail(error),
				error,
			});
		},
		onSettled: (_data, _error, variables) => {
			if (threadId)
				queryClient.invalidateQueries({
					queryKey: threadDetailOperationsListThreadMessagesQueryKey({
						path: { threadId },
					}),
				});
			invalidateThreadListQueries(
				queryClient,
				threadListCacheKeys(
					resolveMailboxesForMessages(
						variables.body.messageIds ?? [],
						messages ?? [],
						mailboxId,
					),
				),
			);
		},
	});

	const applyLabel = useCallback(
		(messageIds: string[], labelId: string, action: RemitImapLabelAction) => {
			if (messageIds.length === 0) return;
			void runChunkedMutation(messageIds, (chunk) =>
				mutateAsync({ body: { messageIds: chunk, labelId, action } }),
			).then(() => invalidateSidebar(queryClient));
		},
		[mutateAsync, queryClient],
	);

	return { applyLabel, isPending };
};
