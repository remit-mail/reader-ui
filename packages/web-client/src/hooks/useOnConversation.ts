import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutationState, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { conversationOptions, loadConversation } from "../lib/conversation";
import { sidebarOptions } from "../lib/sidebar";
import { waitOnce } from "../lib/wait-once";

/** The actions that take a conversation out of its folder. Only one can wait. */
type Filing = "delete" | "move" | "notSpam";

const WAITING = "on-conversation";

/** What takes this conversation out of its folder once all of it is here. */
export const useWaitingFiling = (threadId: string | undefined) =>
	// It reads every wait, because `useMutationState` doesn't look again when only
	// its filter changes.
	useMutationState({
		filters: { mutationKey: [WAITING, "filed"], status: "pending" },
		select: ({ options, state }) => ({
			waiting: options.mutationKey?.[2],
			action: state.variables as Filing,
		}),
	}).find(({ waiting }) => waiting === threadId)?.action;

/** The row that stands for a conversation, or its address while no row is here. */
type Conversation =
	| RemitImapThreadMessageResponse
	| { threadId: string; messageId?: undefined };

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
	const { pushError, solved } = useErrorBanners();

	return useCallback(
		async function run(
			thread: Conversation,
			action: Filing | "read",
			failedTitle: string,
			act: (messages: RemitImapThreadMessageResponse[]) => void,
		): Promise<void> {
			const { threadId } = thread;
			const row = thread.messageId === undefined ? undefined : thread;
			const { queryKey } = conversationOptions(threadId);
			if (row && !queryClient.getQueryState(queryKey)) {
				act([row]);
				return;
			}
			const wanted = action === "read" ? "read" : "filed";
			const load = async () => {
				const messages = await loadConversation(queryClient, threadId);
				// A delete needs the folders too. It says so itself when they don't come.
				if (action === "delete")
					await queryClient.ensureQueryData(sidebarOptions()).catch(() => {});
				return messages;
			};
			await waitOnce(
				queryClient,
				[WAITING, wanted, threadId],
				load,
				action,
			).then(
				(wait) => {
					if (!wait) return;
					solved(wanted, [threadId]);
					act(wait.loaded.length > 0 || !row ? wait.loaded : [row]);
				},
				(error) => {
					const here = queryClient.getQueryData(queryKey)?.pages ?? [];
					const nothingChanged =
						"Not all of its mail loaded, so nothing has changed.";
					pushError({
						title: failedTitle,
						detail: row
							? `Not all mail of "${row.subject || "(No subject)"}" loaded, so nothing has changed.`
							: nothingChanged,
						reportDetail: nothingChanged,
						error,
						target: threadId,
						onRetry: () => void run(thread, action, failedTitle, act),
						unsolved: {
							wanted,
							ids: [
								threadId,
								...here.flatMap(({ items }) =>
									items.map(({ messageId }) => messageId),
								),
							],
							// Something did change, and "Try again" would take that mail along.
							forRest: () => undefined,
						},
					});
				},
			);
		},
		[queryClient, pushError, solved],
	);
};
