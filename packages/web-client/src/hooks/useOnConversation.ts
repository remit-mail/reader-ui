import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { conversationOptions, loadConversation } from "../lib/conversation";

/**
 * Runs an action on every message of a conversation, not only on the row that
 * stands for it in a list. A long conversation is loaded to its end first: when
 * that fails, nothing is done and `failedTitle` says so.
 *
 * A conversation that has not been opened yet isn't loaded, and the action takes
 * the row alone.
 */
export const useOnConversation = () => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const loading = useRef(new Set<string>());

	return useCallback(
		async function run(
			thread: RemitImapThreadMessageResponse,
			failedTitle: string,
			act: (messages: RemitImapThreadMessageResponse[]) => void,
		): Promise<void> {
			const { threadId } = thread;
			if (!queryClient.getQueryData(conversationOptions(threadId).queryKey)) {
				act([thread]);
				return;
			}
			// A second press would act on mail that the first is about to take.
			if (loading.current.has(threadId)) return;
			loading.current.add(threadId);
			await loadConversation(queryClient, threadId)
				.finally(() => loading.current.delete(threadId))
				.then(
					(messages) => act(messages.length > 0 ? messages : [thread]),
					(error) =>
						pushError({
							title: failedTitle,
							detail: "Its older mail didn't load, so nothing has changed.",
							error,
							target: threadId,
							onRetry: () => void run(thread, failedTitle, act),
						}),
				);
		},
		[queryClient, pushError],
	);
};
