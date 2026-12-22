import type {
	RemitImapAccountResponse,
	RemitImapSidebarFolderRow,
} from "@remit/api-http-client/types.gen.ts";

/** The accounts whose mail the unified inbox lists: every one not muted. */
export const unmutedAccounts = (
	accounts: readonly RemitImapAccountResponse[],
): RemitImapAccountResponse[] =>
	accounts.filter((account) => !account.muted?.value);

/** The unread mail of the inboxes that feed the list. */
export const unifiedInboxUnread = (
	accounts: readonly RemitImapAccountResponse[],
	folders: readonly Pick<
		RemitImapSidebarFolderRow,
		"mailboxId" | "unseenCount"
	>[],
): number => {
	const inboxIds = new Set(
		unmutedAccounts(accounts).flatMap((account) =>
			account.folderAppointments
				.filter(({ role }) => role === "Inbox")
				.map(({ mailboxId }) => mailboxId),
		),
	);
	return folders
		.filter(({ mailboxId }) => inboxIds.has(mailboxId))
		.reduce((sum, { unseenCount }) => sum + unseenCount, 0);
};

/**
 * What each row calls its account: the name before the @, or the domain when
 * two accounts share that name. A single account needs no tag.
 */
export const accountTags = (
	accounts: readonly Pick<RemitImapAccountResponse, "accountId" | "email">[],
): ReadonlyMap<string, string> => {
	if (accounts.length < 2) return new Map();
	const nameOf = (email: string) => email.slice(0, email.lastIndexOf("@"));
	const names = accounts.map(({ email }) => nameOf(email));
	return new Map(
		accounts.map(({ accountId, email }) => {
			const name = nameOf(email);
			const shared = names.filter((other) => other === name).length > 1;
			return [accountId, shared ? email.slice(name.length + 1) : name];
		}),
	);
};
