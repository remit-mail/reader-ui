import {
	outboxDetailOperationsDeleteOutboxMessageMutation,
	outboxOperationsListOutboxMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isNotFound } from "../lib/error-classifier";
import { openedDrafts, updateOpenDraft } from "../lib/open-draft";
import { useDropNotices } from "./useDropNotices";
import { freeKeptTexts, hasTextOf, readMail } from "./useSaveDraft";

/**
 * Deletes a mail from its row. What opening it would have shown goes with it, also
 * what couldn't be saved. A text that isn't in it gets a row of its own.
 */
export const useDeleteDraft = (onRefused?: (error: unknown) => void) => {
	const queryClient = useQueryClient();
	const dropNotices = useDropNotices();
	return useMutation({
		...outboxDetailOperationsDeleteOutboxMessageMutation(),
		onMutate: ({ path: { outboxMessageId } }) =>
			hasTextOf(outboxMessageId)
				? readMail(outboxMessageId).catch(() => undefined)
				: undefined,
		onSettled: (_answer, error, { path: { outboxMessageId } }, mail) => {
			// Gone already, which is what was asked for.
			if (error && !isNotFound(error)) {
				onRefused?.(error);
				return;
			}
			dropNotices(
				{ id: outboxMessageId, keptUnder: undefined },
				"save",
				"send",
			);
			for (const draft of openedDrafts(({ id }) => id === outboxMessageId)) {
				updateOpenDraft(draft, { others: [] });
				if (draft.shownIn > 0) continue;
				// Its last save would find the draft gone, and make a new one of it.
				draft.cancelScheduled?.();
				draft.cancelScheduled = undefined;
				updateOpenDraft(draft, { isClosed: true });
			}
			freeKeptTexts(outboxMessageId, { mail });
			void queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesQueryKey(),
			});
		},
	});
};
