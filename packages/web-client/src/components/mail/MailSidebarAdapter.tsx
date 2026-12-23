import {
	outboxOperationsListOutboxMessagesOptions,
	threadOperationsListThreadsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapMailboxResponse,
	RemitImapSidebarLabelRow,
} from "@remit/api-http-client/types.gen.ts";
import type {
	NavAccount,
	NavLabel,
	NavLinkComponent,
	NavMailboxNote,
	NavMailboxRole,
} from "@remit/ui";
import { NavSidebar, PhoneDrawer } from "@remit/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useCollectionUnreadCount } from "../../hooks/useCollectionThreads";
import { useFoldersByAccount } from "../../hooks/useSidebar";
import { UNIFIED_INBOX } from "../../lib/collection-criteria";
import { folderFailure, folderUnavailable } from "../../lib/folder-failure";
import {
	buildMailboxRoleMap,
	labelForMailbox,
	shouldShowUnreadBadgeForRole,
} from "../../lib/folder-roles";
import { withoutLabelFolders } from "../../lib/label-folders";
import { readLastAccount, writeLastAccount } from "../../lib/last-account";
import { useMailContext } from "../../lib/mail-context";
import { isOutboxListRow } from "../../lib/outbox-status";
import {
	labelIdOfNavId,
	labelNavId,
	NavLink,
	useSelectedNavId,
} from "../../routing";

type Translator = (key: string, fallback: string) => string;

const startsWithDigit = (str: string): boolean => /^\d/.test(str);

const compareLabelNames = (a: string, b: string): number => {
	const aStartsWithDigit = startsWithDigit(a);
	const bStartsWithDigit = startsWithDigit(b);
	if (aStartsWithDigit && !bStartsWithDigit) return -1;
	if (!aStartsWithDigit && bStartsWithDigit) return 1;
	return a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });
};

/**
 * Split a mailbox list into pinned system rows and alpha-sorted plain
 * folders. RFC 032 exclusive-folder-appointment (#976): "system" now means
 * "appointed to a role in this account's folderAppointments map" — nothing is
 * deduped here, because two folders can never share a role by construction.
 * The kit re-pins/orders system rows by role itself; the adapter only needs
 * to alpha-order the folders.
 */
function sortMailboxes(
	mailboxes: RemitImapMailboxResponse[],
	roleMap: Map<string, NavMailboxRole>,
	t: Translator,
): {
	system: RemitImapMailboxResponse[];
	labels: RemitImapMailboxResponse[];
} {
	const system: RemitImapMailboxResponse[] = [];
	const labels: RemitImapMailboxResponse[] = [];

	for (const mailbox of mailboxes) {
		if (roleMap.has(mailbox.mailboxId)) {
			system.push(mailbox);
		} else {
			labels.push(mailbox);
		}
	}

	labels.sort((a, b) =>
		compareLabelNames(
			labelForMailbox(a, undefined, t),
			labelForMailbox(b, undefined, t),
		),
	);

	return { system, labels };
}

const folderNote = (
	mb: RemitImapMailboxResponse,
): NavMailboxNote | undefined => {
	const unavailable = folderUnavailable(mb);
	if (unavailable) return { kind: "unavailable", text: unavailable };
	const failure = folderFailure(mb);
	if (failure) return { kind: "failure", text: failure };
	return undefined;
};

/**
 * Convert an API mailbox to a NavMailbox for the kit: `role` comes from the
 * account's folder-role map (RFC 032 exclusive-folder-appointment, #976), the
 * label follows `displayNameOverride` then the role's canonical name then the
 * provider leaf, and the badge follows the role.
 */
function toNavMailbox(
	mb: RemitImapMailboxResponse,
	role: NavMailboxRole | undefined,
	t: Translator,
) {
	const showBadge = shouldShowUnreadBadgeForRole(role) && mb.unseenCount > 0;
	return {
		id: mb.mailboxId,
		name: labelForMailbox(mb, role, t),
		unseen: showBadge ? mb.unseenCount : undefined,
		role,
		fullPath: mb.fullPath,
		note: folderNote(mb),
	};
}

function toNavLabels(labels: RemitImapSidebarLabelRow[]): NavLabel[] {
	return labels.map((label) => ({
		id: labelNavId(label.labelId),
		name: label.name,
		color: label.color,
		unseen: label.unreadCount > 0 ? label.unreadCount : undefined,
	}));
}

/**
 * Data bridge that reads the one sidebar query,
 * maps its rows onto the kit's NavAccount shape, and renders each entry as a real
 * router anchor via the kit's `linkComponent` render-prop. Replaces the retired
 * local MailSidebar (#898). The sidebar and the phone's drawer both read it.
 */
function useMailNav(accounts: RemitImapAccountResponse[]) {
	const queryClient = useQueryClient();
	const selectedNavId = useSelectedNavId();
	const { onSearchChange, onCloseSearch } = useMailContext();
	const { t } = useTranslation("mail", { useSuspense: false });
	const translator: Translator = useCallback(
		(key, fallback) => t(key, { defaultValue: fallback }),
		[t],
	);

	const { labels, foldersByAccount, isPending, isError, refetch } =
		useFoldersByAccount(accounts);
	const navLabels = useMemo(() => toNavLabels(labels), [labels]);
	const inboxUnseen = useCollectionUnreadCount(UNIFIED_INBOX);

	const { data: outboxResponse } = useQuery(
		outboxOperationsListOutboxMessagesOptions(),
	);

	const outboxPendingCount = useMemo(
		() =>
			(outboxResponse?.items ?? []).filter((item) =>
				isOutboxListRow(item.status),
			).length,
		[outboxResponse?.items],
	);

	const navAccounts: NavAccount[] = useMemo(() => {
		return accounts.map((account, i) => {
			const allMailboxes = foldersByAccount[i];
			const mailboxes = withoutLabelFolders(allMailboxes, labels);
			const roleMap = buildMailboxRoleMap(account.folderAppointments);
			const { system, labels: folders } = sortMailboxes(
				mailboxes,
				roleMap,
				translator,
			);

			const status: NavAccount["status"] = isError
				? "error"
				: isPending
					? "loading"
					: "ready";

			return {
				id: account.accountId,
				label: account.email,
				email: account.email,
				hierarchyDelimiter: allMailboxes[0]?.hierarchyDelimiter ?? "",
				muted: Boolean(account.muted),
				// Outbox is a shared singleton shown inside each account's section,
				// matching existing sidebar behaviour.
				outboxPending: outboxPendingCount,
				status,
				onRetry: () => void refetch(),
				mailboxes: [...system, ...folders].map((mb) =>
					toNavMailbox(mb, roleMap.get(mb.mailboxId), translator),
				),
			};
		});
	}, [
		accounts,
		foldersByAccount,
		outboxPendingCount,
		translator,
		labels,
		isPending,
		isError,
		refetch,
	]);

	// Invalidate a mailbox's thread list on navigation so a re-visit always
	// fetches fresh data (mirrors the retired MailboxItem behaviour).
	const invalidateMailboxThreads = (mailboxId: string) => {
		queryClient.invalidateQueries({
			queryKey: threadOperationsListThreadsQueryKey({
				path: { mailboxId },
				query: { order: "desc" },
			}),
		});
	};

	const linkComponent: NavLinkComponent = ({
		navId,
		className,
		ariaLabel,
		title,
		children,
		onClick,
	}) => {
		if (navId === "inbox") {
			return (
				<NavLink
					to="/mail/inbox"
					search={{ q: undefined }}
					activeOptions={{ includeSearch: false }}
					onClick={() => onClick?.()}
					className={className}
					aria-label={ariaLabel}
					title={title}
				>
					{children}
				</NavLink>
			);
		}
		if (navId === "outbox") {
			return (
				<NavLink
					to="/mail/outbox"
					search={{ q: undefined }}
					onClick={() => onClick?.()}
					className={className}
					aria-label={ariaLabel}
					title={title}
				>
					{children}
				</NavLink>
			);
		}
		if (navId === "flagged") {
			return (
				<NavLink
					to="/mail/flagged"
					search={{ q: undefined }}
					onClick={() => onClick?.()}
					className={className}
					aria-label={ariaLabel}
					title={title}
				>
					{children}
				</NavLink>
			);
		}
		const labelId = labelIdOfNavId(navId);
		if (labelId) {
			return (
				<NavLink
					to="/mail/label/$labelId"
					params={{ labelId }}
					search={{ q: undefined }}
					onClick={() => onClick?.()}
					className={className}
					aria-label={ariaLabel}
					title={title}
				>
					{children}
				</NavLink>
			);
		}
		return (
			<NavLink
				to="/mail/$mailboxId"
				params={{ mailboxId: navId }}
				// Drop any stale search query when switching mailbox; the list route
				// is above the open conversation, so it leaves nothing behind.
				search={{ q: undefined }}
				onClick={() => {
					invalidateMailboxThreads(navId);
					onClick?.();
				}}
				className={className}
				aria-label={ariaLabel}
				title={title}
			>
				{children}
			</NavLink>
		);
	};

	const handleSelectNav = (navId: string) => {
		// Navigation is handled by the router <Link>; this runs the
		// post-selection side effects.
		//
		// Clearing the field is one of them. Every link above drops `q`, and the
		// shell re-seeds the field from the destination's `q` when the view
		// changes — but picking the folder you are already in is the same view,
		// so the shell leaves the field alone and the previous query would sit in
		// the bar over a list that no longer has it in the URL. Selecting a nav
		// entry is an unambiguous "show me this", so it clears here regardless.
		// It is a user action, not a mirror, so it cannot race in-flight typing.
		onSearchChange("");
		onCloseSearch();
		const account = navAccounts.find(({ mailboxes }) =>
			mailboxes.some(({ id }) => id === navId),
		);
		if (account) writeLastAccount(account.id);
	};

	return {
		accounts: navAccounts,
		labels: navLabels,
		inboxUnseen,
		selectedNavId,
		onSelectNav: handleSelectNav,
		linkComponent,
	};
}

interface MailSidebarAdapterProps {
	accounts: RemitImapAccountResponse[];
}

/** The folders under Mail in the desktop sidebar. */
export function MailSidebarAdapter({ accounts }: MailSidebarAdapterProps) {
	return <NavSidebar {...useMailNav(accounts)} />;
}

/** The folders in the drawer a phone's bar pulls up. */
export function MailDrawerAdapter({
	accounts,
	footer,
}: MailSidebarAdapterProps & { footer: ReactNode }) {
	const nav = useMailNav(accounts);
	const lastAccountId = readLastAccount();
	return (
		<PhoneDrawer
			{...nav}
			defaultAccountId={nav.accounts.find(({ id }) => id === lastAccountId)?.id}
			footer={footer}
		/>
	);
}
