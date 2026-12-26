import { outboxOperationsListOutboxMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { outboxDetailOperationsDeleteOutboxMessage } from "@remit/api-http-client/sdk.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reportedDetail } from "../components/compose/draft-failure-copy";
import { useErrorBanners } from "../components/ui/error-banner-context";
import {
	isNotFound,
	mayHaveHappened,
	plainReason,
} from "../lib/error-classifier";
import { openedDrafts, updateOpenDraft } from "../lib/open-draft";
import { useDropNotices } from "./useDropNotices";
import { dropDraftFromOutboxList } from "./useOutboxList";
import { freeKeptTexts, hasTextOf, readMail } from "./useSaveDraft";

/** Gone already is what was asked for. Any other failure says nothing about it. */
const whenGone = (error: unknown): undefined => {
	if (!isNotFound(error)) throw error;
};

/**
 * Deletes a mail from its row. What opening it would have shown goes with it, also
 * what couldn't be saved. A text that isn't in it gets a row of its own, so a mail
 * that this tab has text of isn't deleted when it can't be read first.
 */
export const useDeleteDraft = () => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const dropNotices = useDropNotices();
	return useMutation({
		// Offline it fails at once and says so, where a paused delete says nothing.
		networkMode: "always",
		mutationFn: async (outboxMessageId: string) => {
			const mail = hasTextOf(outboxMessageId)
				? await readMail(outboxMessageId).catch(whenGone)
				: undefined;
			await outboxDetailOperationsDeleteOutboxMessage({
				path: { outboxMessageId },
				throwOnError: true,
			}).catch(whenGone);
			return mail;
		},
		onSuccess: (mail, outboxMessageId) => {
			dropDraftFromOutboxList(queryClient, outboxMessageId);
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
		},
		onError: (error) => {
			const reason = plainReason(error);
			pushError({
				title: "Couldn't delete message",
				detail: mayHaveHappened(error) ? `${reason} Try again.` : reason,
				reportDetail: reportedDetail(error),
				error,
			});
		},
		onSettled: () => {
			void queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesQueryKey(),
			});
		},
	});
};
