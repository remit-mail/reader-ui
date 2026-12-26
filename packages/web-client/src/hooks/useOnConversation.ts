import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	MutationObserver,
	useMutationState,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { conversationOptions, loadConversation } from "../lib/conversation";

/** The actions that take a conversation out of its folder. Only one can wait. */
type Filing = "delete" | "move" | "notSpam";

const waitingKey = (threadId: string | undefined, action: "file" | "read") => [
	"on-conversation",
	threadId,
	action,
];

/** What takes this conversation out of its folder once all of it is here. */
export const useWaitingFiling = (threadId: string | undefined) =>
	useMutationState({
		filters: { mutationKey: waitingKey(threadId, "file"), status: "pending" },
		select: ({ state }) => state.variables as Filing,
	}).at(0);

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
			action: Filing | "read",
			failedTitle: string,
			act: (messages: RemitImapThreadMessageResponse[]) => void,
		): Promise<void> {
			const { threadId } = thread;
			if (!queryClient.getQueryState(conversationOptions(threadId).queryKey)) {
				act([thread]);
				return;
			}
			// A second press, on whichever button or key, would act on mail that the
			// first is about to take.
			const mutationKey = waitingKey(
				threadId,
				action === "read" ? "read" : "file",
			);
			if (queryClient.isMutating({ mutationKey }) > 0) return;
			await new MutationObserver(queryClient, {
				mutationKey,
				mutationFn: (_action: typeof action) =>
					loadConversation(queryClient, threadId),
				networkMode: "always",
				gcTime: 0,
			})
				.mutate(action)
				.then(
					(messages) => act(messages.length > 0 ? messages : [thread]),
					(error) =>
						pushError({
							title: failedTitle,
							detail: `Not all mail of "${thread.subject || "(No subject)"}" loaded, so nothing has changed.`,
							reportDetail:
								"Not all of its mail loaded, so nothing has changed.",
							error,
							target: threadId,
							onRetry: () => void run(thread, action, failedTitle, act),
						}),
				);
		},
		[queryClient, pushError],
	);
};
