import { useNavigate, useParams } from "@tanstack/react-router";
import { useCallback, useEffect } from "react";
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

/** Close it again, landing back on the outbox. */
export function useCloseOutboxDraft(): () => void {
	return useNavigateToBrowsedList();
}

/**
 * Back on the outbox when the open message is no longer in it: it was sent or
 * deleted. A replace, because Back would only lead here again.
 */
export function useLeaveGoneOutboxDraft(isGone: boolean): void {
	const navigate = useNavigate();
	useEffect(() => {
		if (!isGone) return;
		navigate({ to: "/mail/outbox", search: (prev) => prev, replace: true });
	}, [isGone, navigate]);
}
