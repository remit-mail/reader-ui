import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { conversationOptions, loadConversation } from "../lib/conversation";

/**
 * The actions that wait for their conversation. A second press for the same one,
 * on whichever button or key, would act on mail that the first is about to take.
 */
const waiting = new Set<string>();

/**
 * Runs an action on every message of a conversation, not only on the row that
 * stands for it in a list. A long conversation is loaded to its end first: when
 * that fails, nothing is done and `failedTitle` says so.
 *
 * A conversation that nobody has asked for yet isn't loaded, and the action takes
 * the row alone.
 */
export const useOnConversation = () => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();

	return useCallback(
		async function run(
			thread: RemitImapThreadMessageResponse,
			failedTitle: string,
			act: (messages: RemitImapThreadMessageResponse[]) => void,
		): Promise<void> {
			const { threadId } = thread;
			if (!queryClient.getQueryState(conversationOptions(threadId).queryKey)) {
				act([thread]);
				return;
			}
			const action = `${failedTitle}:${threadId}`;
			if (waiting.has(action)) return;
			waiting.add(action);
			await loadConversation(queryClient, threadId)
				.finally(() => waiting.delete(action))
				.then(
					(messages) => act(messages.length > 0 ? messages : [thread]),
					(error) =>
						pushError({
							title: failedTitle,
							detail: "Not all of its mail loaded, so nothing has changed.",
							error,
							target: threadId,
							onRetry: () => void run(thread, failedTitle, act),
						}),
				);
		},
		[queryClient, pushError],
	);
};
