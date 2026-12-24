import {
	useLocation,
	useNavigate,
	useParams,
	useRouterState,
} from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import {
	type BrowsedList,
	locationOpensDetail,
	mailListRoute,
} from "../lib/mail-route";

export type { BrowsedList };

/**
 * The list the address is browsing, as the values a navigation to it needs.
 *
 * Every surface a list can open — compose, a reply, a conversation — reads the
 * same answer, so the four lists cannot disagree about which one is underneath.
 *
 * The same object until the address moves, so a caller can memoize on it.
 */
export function useBrowsedList(): BrowsedList {
	const list = useRouterState({
		select: (state) => mailListRoute(state.matches)?.list,
	});
	const mailbox = useParams({ from: "/mail/$mailboxId", shouldThrow: false });
	const mailboxId = mailbox?.mailboxId;
	const label = useParams({ from: "/mail/label/$labelId", shouldThrow: false });
	const labelId = label?.labelId;
	return useMemo(
		() => ({ list, mailboxId, labelId }),
		[list, mailboxId, labelId],
	);
}

/**
 * Whether the address names something the list has open below it — a
 * conversation, a draft, the compose surface.
 *
 * Answers off the pathname, which is what says where the reader is going while
 * the destination mounts; see `locationOpensDetail`.
 */
export function useOpensDetail(): boolean {
	const { pathname } = useLocation();
	return locationOpensDetail(pathname);
}

/**
 * Back up to the list, leaving whatever it had open.
 *
 * A push, like the open was: leaving is a move the reader makes, and Back is
 * how they undo it. Every branch lands somewhere real — the unified inbox is
 * the fallback, because a list this cannot name still has to put them on one
 * rather than strand them inside a surface they just dismissed.
 */
export function useNavigateToBrowsedList(): () => Promise<void> {
	const navigate = useNavigate();
	const { list, mailboxId, labelId } = useBrowsedList();

	return useCallback(() => {
		const search = (prev: Record<string, unknown>) => prev;
		if (list === "flagged") {
			return navigate({ to: "/mail/flagged", search });
		}
		if (list === "outbox") {
			return navigate({ to: "/mail/outbox", search });
		}
		if (list === "mailbox" && mailboxId) {
			return navigate({
				to: "/mail/$mailboxId",
				params: { mailboxId },
				search,
			});
		}
		if (list === "label" && labelId) {
			return navigate({
				to: "/mail/label/$labelId",
				params: { labelId },
				search,
			});
		}
		return navigate({ to: "/mail/inbox", search });
	}, [navigate, list, mailboxId, labelId]);
}
