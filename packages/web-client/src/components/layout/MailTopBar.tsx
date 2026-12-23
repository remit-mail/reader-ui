/**
 * The mail's top bar: the one search field, then Compose and the actions that
 * belong to the app rather than to the open message.
 *
 * The list header drops its own field wherever this bar is mounted, so the page
 * has one search input and "/" has one target. The field's chip is the scope of
 * the folder being browsed; removing it searches everything. Typed `in:` and
 * `from:` terms are already visible in the field, so they are not chipped.
 */
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	RefreshButton,
	SearchBar,
	shortcutHintForAction,
} from "@remit/ui";
import { Bug, SquarePen } from "@remit/ui/icons";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { AccountMenu } from "../../auth/AccountMenu";
import { useRefreshControl } from "../../hooks/useRefreshControl";
import { useSearchScope } from "../../hooks/useSearchScope";
import { openBugReport } from "../../lib/bug-report";
import { useMailContext } from "../../lib/mail-context";
import { useMailFreshness } from "../../lib/mail-freshness";
import { invalidateInboxUnread } from "../../lib/sidebar";
import {
	invalidateThreadListQueries,
	threadListCacheKeys,
} from "../../lib/thread-list-cache";
import { useOpenCompose } from "../../routing";

/**
 * Only the unscoped inbox may claim to search all mail. A folder whose name has
 * not loaded yet is already narrowed but has no chip, so it says neither.
 */
const SEARCH_PLACEHOLDER = {
	global: "Search all mail",
	pending: "Search mail",
	scoped: "Search this folder",
} as const;

interface MailTopBarProps {
	accounts: RemitImapAccountResponse[];
}

export function MailTopBar({ accounts }: MailTopBarProps) {
	const {
		searchInput,
		onSearchChange,
		onSearchClear,
		onSearchClearQuery,
		resultFolderIndex,
	} = useMailContext();
	const queryClient = useQueryClient();
	const compose = useOpenCompose();
	const { scope, clearScope } = useSearchScope(accounts);
	const chips =
		scope.kind === "scoped"
			? [{ id: scope.chip.id, label: scope.chip.label, tone: "scope" as const }]
			: undefined;

	// Every connected account — the global refresh's whole point, distinct from
	// the account-scoped controls on the list headers.
	const allAccountIds = useMemo(
		() => accounts.map((account) => account.accountId),
		[accounts],
	);
	const { hasNewMail } = useMailFreshness();
	const {
		state: refreshState,
		errorMessage: refreshError,
		refresh,
	} = useRefreshControl(allAccountIds, {
		// Without this the bar's refresh confirmed against a thread list it
		// never reloaded: the sync landed, the button ticked, and the mail it
		// fetched stayed off screen until something else invalidated the list.
		// Every open account's folders, so whichever list is on screen reloads.
		reload: () => {
			invalidateThreadListQueries(
				queryClient,
				threadListCacheKeys(resultFolderIndex.keys()),
			);
			void invalidateInboxUnread(queryClient);
		},
	});

	const composeShortcut = shortcutHintForAction("compose");

	return (
		<>
			<SearchBar
				value={searchInput}
				onChange={onSearchChange}
				onClear={onSearchClear}
				onClearQuery={onSearchClearQuery}
				chips={chips}
				onRemoveChip={clearScope}
				placeholder={SEARCH_PLACEHOLDER[scope.kind]}
				className="max-w-md flex-1"
			/>
			<div className="ml-auto flex items-center gap-2">
				<Button
					title={composeShortcut ? `Compose (${composeShortcut})` : undefined}
					onClick={() => compose()}
				>
					<SquarePen />
					Compose
				</Button>
				<Button
					variant="ghost"
					size="icon"
					title="Report a bug"
					aria-label="Report a bug"
					onClick={openBugReport}
				>
					<Bug />
				</Button>
				<RefreshButton
					state={refreshState}
					onRefresh={refresh}
					label="Refresh all accounts"
					errorMessage={refreshError}
					hasUpdate={hasNewMail(allAccountIds)}
				/>
				<AccountMenu />
			</div>
		</>
	);
}
