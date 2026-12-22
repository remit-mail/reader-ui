import { useSidebar } from "./useSidebar";

interface MailboxAccountResolution {
	accountId: string | undefined;
	isLoading: boolean;
}

/**
 * Resolve the owning account for a single mailbox by id.
 *
 * Returns `accountId: undefined` while the folders are still loading, or when
 * no account holds this mailbox.
 *
 * Used by per-message Move actions where the `MessageActionMenu` only knows
 * the mailboxId — the picker must scope to the correct account or the
 * destination list would mix folders from unrelated accounts.
 *
 * A caller that already knows its account passes `undefined`, and nothing is
 * asked for.
 */
export const useMailboxAccount = (
	mailboxId: string | undefined,
): MailboxAccountResolution => {
	const { folders, isPending } = useSidebar({ enabled: !!mailboxId });
	return {
		accountId: folders.find((folder) => folder.mailboxId === mailboxId)
			?.accountId,
		isLoading: !!mailboxId && isPending,
	};
};
