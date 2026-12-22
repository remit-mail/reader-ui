import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { buildMailboxRoleMap, labelForMailbox } from "../lib/folder-roles";
import { useBrowsedList } from "../routing";
import { useSidebar } from "./useSidebar";

interface UseCurrentMailboxNameOptions {
	accounts: RemitImapAccountResponse[];
}

/**
 * Resolves a display label for the mailbox or pseudo-mailbox the user is
 * currently looking at — used by the mobile top bar so it reads e.g.
 * "Inbox" or "Outbox" instead of the static "Remit" branding.
 *
 * Priority:
 *   - `/mail/outbox` → "Outbox"
 *   - `/mail/label/$labelId` → the label's name
 *   - `/mail/$mailboxId` → display name from the mailbox query
 *   - everything else (e.g. `/mail` mid-redirect) → `null`
 */
export const useCurrentMailboxName = ({
	accounts,
}: UseCurrentMailboxNameOptions): string | null => {
	const { list, mailboxId, labelId } = useBrowsedList();
	const { labels, folders } = useSidebar();
	const { t } = useTranslation("mail", { useSuspense: false });
	const translator = useCallback(
		(key: string, fallback: string) => t(key, { defaultValue: fallback }),
		[t],
	);

	if (list === "outbox") return "Outbox";
	if (list === "label")
		return labels.find((label) => label.labelId === labelId)?.name ?? null;
	if (!mailboxId) return null;

	const folder = folders.find((one) => one.mailboxId === mailboxId);
	const account = accounts.find((one) => one.accountId === folder?.accountId);
	if (!folder || !account) return null;
	const roleMap = buildMailboxRoleMap(account.folderAppointments);
	return labelForMailbox(folder, roleMap.get(mailboxId), translator);
};

/** The folder being browsed, or undefined while it is unresolvable. */
const useCurrentFolder = () => {
	const { mailboxId } = useBrowsedList();
	const { folders } = useSidebar({ enabled: !!mailboxId });
	return folders.find((folder) => folder.mailboxId === mailboxId);
};

/**
 * Resolves the authoritative unread (unseen) total for the current mailbox.
 *
 * Returns `unseenCount` (the true server-side total), not a count derived from
 * the loaded infinite-query pages, which would undercount on any mailbox larger
 * than one page and creep upward as the user scrolls. Returns `null` when the
 * mailbox isn't resolvable yet (loading, or no `mailboxId`), letting callers
 * fall back to a loaded-derived count.
 */
export const useCurrentMailboxUnseenCount = (): number | null =>
	useCurrentFolder()?.unseenCount ?? null;

/**
 * The current mailbox's total message count. `0` while it is unresolvable, so a
 * surface gated on "holds at least one message" — Empty Trash (#847) — stays
 * down rather than offering a verb over a folder nothing is known about yet.
 */
export const useCurrentMailboxMessageCount = (): number =>
	useCurrentFolder()?.messageCount ?? 0;
