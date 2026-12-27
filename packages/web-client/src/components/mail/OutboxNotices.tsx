import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { isSinglePaneTier, useLayoutTier } from "../../hooks/useLayoutTier";
import { outboxListOptions } from "../../hooks/useOutboxList";
import {
	type NoticeWord,
	outboxNotice,
	readSeenUntil,
	writeSeenUntil,
} from "../../lib/outbox-notice";
import {
	useBrowsedList,
	useGoToOutbox,
	useIsComposing,
	useOutboxDraftId,
} from "../../routing";
import { useErrorBanners } from "../ui/error-banner-context";

const READ_AGAIN_MS = 5_000;

/**
 * One notice for the mails with this word, until somebody closes it, presses its
 * button or sees them in the Outbox.
 */
function useOutboxNotice(
	word: NoticeWord,
	mails: readonly RemitImapOutboxMessageResponse[],
	where: { isInOutbox: boolean; isListShown: boolean },
) {
	const { isInOutbox, isListShown } = where;
	const [seenUntil, setSeenUntil] = useState(() => readSeenUntil(word));
	const { severity, title, detail, outboxMessageId, updatedAt } =
		outboxNotice(mails, word, seenUntil) ?? {};
	const { pushError, dismissError } = useErrorBanners();
	const goToOutbox = useGoToOutbox();
	const see = useCallback(
		(until: number) => {
			writeSeenUntil(word, until);
			setSeenUntil(until);
		},
		[word],
	);
	useEffect(() => {
		if (isListShown && updatedAt) see(updatedAt);
	}, [isListShown, updatedAt, see]);
	useEffect(() => {
		if (isInOutbox || !title || !updatedAt) return;
		const id = pushError({
			severity,
			title,
			detail,
			isNoFault: true,
			retryLabel: outboxMessageId ? "Open message" : "Open Outbox",
			onRetry: () => goToOutbox(outboxMessageId),
			onClose: () => see(updatedAt),
		});
		return () => dismissError(id);
	}, [
		isInOutbox,
		severity,
		title,
		detail,
		outboxMessageId,
		updatedAt,
		pushError,
		dismissError,
		goToOutbox,
		see,
	]);
}

/**
 * Follows the mails that are on their way, and says on any screen that one wasn't
 * sent, or may have been. The Outbox says it itself.
 *
 * It reads the Outbox when the app opens, when somebody comes back to the tab and
 * after a change, such as a Send. Then it reads it every few seconds, for as long as
 * a mail is on its way or that read failed. A hidden tab asks nothing.
 */
export function OutboxNotices() {
	const { data } = useQuery({
		...outboxListOptions(),
		refetchOnWindowFocus: "always",
		refetchInterval: ({ state }) =>
			state.isInvalidated ||
			state.data?.items.some(
				({ status }) => status === "queued" || status === "sending",
			)
				? READ_AGAIN_MS
				: false,
	});
	const isComposing = useIsComposing();
	const isInOutbox = useBrowsedList().list === "outbox" && !isComposing;
	const isSinglePane = isSinglePaneTier(useLayoutTier());
	const isMailOpen = useOutboxDraftId() !== undefined;
	const where = {
		isInOutbox,
		isListShown: isInOutbox && !(isSinglePane && isMailOpen),
	};
	const mails = data?.items ?? [];
	useOutboxNotice("notSent", mails, where);
	useOutboxNotice("mayHaveBeenSent", mails, where);
	return null;
}
