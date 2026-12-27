import { useNavigate, useParams } from "@tanstack/react-router";
import { useCallback } from "react";
import { withoutComposeSeed } from "../lib/mail-search";
import { useNavigateToBrowsedList } from "./browsed-list";

/**
 * The outbox message the reader has open, read off the path.
 *
 * The message is a child route of the list, and the list layout mounts the
 * panes above the `Outlet` — so it asks the router which of its children
 * matched rather than reading a param it does not own. The `from` names a real
 * route, so a segment that does not exist fails to compile.
 */
export function useOutboxDraftId(): string | undefined {
	const draft = useParams({
		from: "/mail/outbox/draft/$outboxMessageId",
		shouldThrow: false,
	});
	return draft?.outboxMessageId;
}

/** Open an outbox message in the reading pane. */
export function useOpenOutboxDraft(): (outboxMessageId: string) => void {
	const navigate = useNavigate();

	return useCallback(
		(outboxMessageId: string) => {
			navigate({
				to: "/mail/outbox/draft/$outboxMessageId",
				params: { outboxMessageId },
				search: withoutComposeSeed,
			});
		},
		[navigate],
	);
}

/**
 * Go to the Outbox from any other screen, on one mail or on the list. A search that
 * was open there stays behind, because it could hide the mail.
 */
export function useGoToOutbox(): (outboxMessageId?: string) => void {
	const navigate = useNavigate();

	return useCallback(
		(outboxMessageId?: string) => {
			if (!outboxMessageId) {
				navigate({ to: "/mail/outbox" });
				return;
			}
			navigate({
				to: "/mail/outbox/draft/$outboxMessageId",
				params: { outboxMessageId },
			});
		},
		[navigate],
	);
}

/** Close it again, landing back on the outbox. */
export function useCloseOutboxDraft(): () => void {
	return useNavigateToBrowsedList();
}
