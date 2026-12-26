import {
	FailureAlert,
	KeyboardShortcutsPanel,
	type SearchCaretRequest,
	useTriageKeyboard,
} from "@remit/ui";
import { Search, SquarePen } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { AppFrame } from "../components/layout/AppFrame";
import { AppShellSkeleton } from "../components/layout/AppShellSkeleton";
import { MailShellProvider } from "../components/layout/MailShell";
import { MailTopBar } from "../components/layout/MailTopBar";
import { MailNav, MailNavSettings } from "../components/mail/MailNav";
import { MailSidebarAdapter } from "../components/mail/MailSidebarAdapter";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import { useKeyboardNavigation } from "../hooks/useKeyboardNavigation";
import { isSinglePaneTier, useLayoutTier } from "../hooks/useLayoutTier";
import { useMailboxNameIndex } from "../hooks/useMailboxNameIndex";
import { useNoConnection } from "../hooks/useNoConnection";
import { useResultFolderIndex } from "../hooks/useResultFolderIndex";
import { configOptions } from "../lib/config-options";
import { whyItFailed } from "../lib/error-classifier";
import { MailContext } from "../lib/mail-context";
import { MailFreshnessProvider } from "../lib/mail-freshness";
import { MAIL_INBOX_ROUTE_ID, mailListRoute } from "../lib/mail-route";
import { mailSearchSchema } from "../lib/mail-search";
import { buildAccountNameIndex } from "../lib/search-token-index";
import { mailAccountsOf } from "../lib/sign-in";
import {
	useBrowsedList,
	useGoToSection,
	useIsComposing,
	useOpenCompose,
	useOpenPanel,
	useOpensDetail,
	useSearchField,
	useSetOpenPanel,
} from "../routing";
import "../lib/client";

// `MailContext` / `useMailContext` live in `@/lib/mail-context` so the provider
// here and the child-route consumers resolve to a single module instance — see
// that file for why the alias-vs-relative route-tree import split otherwise
// breaks context.
export { useMailContext } from "../lib/mail-context";

export const Route = createFileRoute("/mail")({
	// Start config without blocking the shell's first paint. Each list owns
	// the queries for the rows it displays.
	loader: ({ context: { queryClient } }) => {
		void queryClient.prefetchQuery(configOptions());
	},
	component: MailLayout,
	pendingComponent: AppShellSkeleton,
	validateSearch: mailSearchSchema,
});

function MailLayout() {
	const navigate = useNavigate();
	// Phones and upright tablets show a SINGLE pane, which swaps in place
	// between the list, the open thread and compose.
	const isSinglePane = isSinglePaneTier(useLayoutTier());
	const openPanel = useOpenPanel();
	const setOpenPanel = useSetOpenPanel();
	const showShortcuts = openPanel === "shortcuts";
	const intelligenceOpen = openPanel === "intelligence";
	const closePanel = useCallback(() => setOpenPanel(undefined), [setOpenPanel]);
	const openIntelligence = useCallback(
		() => setOpenPanel("intelligence"),
		[setOpenPanel],
	);

	// The one search field and the query it commits (`useSearchField`): seeded
	// from the URL, mirrored back by each list route's own `useSearchMirror`,
	// and re-seeded from the address whenever the reader leaves the view (#47).
	const { searchInput, committedQuery, viewKey, setSearchInput } =
		useSearchField();

	const configQuery = useQuery(configOptions());
	const {
		data: config,
		isLoading,
		error: configError,
		refetch: refetchConfig,
	} = configQuery;
	const isOffline = useNoConnection(configQuery);
	const isConfigError = configError !== null && !config;

	// Opened without a connection, the page shows kept mail or a new message before
	// there is an account. Loading the account then takes neither away.
	const [isPageShown, setIsPageShown] = useState(false);
	if (!isPageShown && !isLoading && !configError) setIsPageShown(true);

	// A failed refresh keeps the mail on screen.
	const refreshError = config && configError;
	const { pushError, dismissError } = useErrorBanners();
	useEffect(() => {
		if (!refreshError) return;
		const id = pushError({
			title: "Couldn't load your account",
			detail: formatErrorDetail(refreshError),
			error: refreshError,
			onRetry: () => void refetchConfig(),
		});
		return () => dismissError(id);
	}, [refreshError, pushError, dismissError, refetchConfig]);

	// First-run guard: a zero-account user goes to the onboarding wizard. This
	// lives here (not a blocking beforeLoad) so a cold load paints the skeleton
	// shell immediately; the redirect fires once config arrives. It guards the
	// /mail parent so it holds for every child route — index redirect, unified
	// inbox (#426/#484), etc.
	const hasNoAccounts = Boolean(config && (config.accounts?.length ?? 0) === 0);
	useEffect(() => {
		if (!hasNoAccounts) return;
		navigate({ to: "/onboarding", replace: true });
	}, [hasNoAccounts, navigate]);

	// Global keyboard shortcut for help
	useKeyboardNavigation({
		enabled: !showShortcuts,
		bindings: [
			{
				key: "?",
				action: "help",
				handler: () => setOpenPanel("shortcuts"),
				noModifiers: false, // Allow shift+/
				preventDefault: true,
			},
		],
	});

	// `c` / ⌘N off the mailbox routes — the unified inbox, Flagged, the outbox.
	// On a mailbox the pane's own triage layer owns the key, so this is disabled
	// there rather than firing a second compose alongside it, and while the
	// composer is up the key belongs to whatever is being typed. An open modal
	// contains the key through the shared overlay stack, so this layer never
	// opens compose out from under one (#959).
	const openCompose = useOpenCompose();
	const isComposing = useIsComposing();
	const opensDetail = useOpensDetail();
	const onMailbox = useRouterState({
		select: (s) => mailListRoute(s.matches)?.list === "mailbox",
	});
	const composeHandlers = useMemo(
		() => ({ compose: openCompose }),
		[openCompose],
	);
	useTriageKeyboard({
		enabled: !onMailbox && !isComposing,
		handlers: composeHandlers,
	});

	const accounts = useMemo(() => mailAccountsOf(config), [config]);
	const mailboxNameIndex = useMailboxNameIndex(accounts);
	const resultFolderIndex = useResultFolderIndex(accounts).index;
	const accountNameIndex = useMemo(
		() => buildAccountNameIndex(accounts),
		[accounts],
	);

	// Search belongs to the view it was opened on, so leaving that view closes it.
	const [openedSearch, setOpenedSearch] = useState<{
		view: string;
		as: "screen" | "field";
		caret?: SearchCaretRequest;
	}>();
	const [searchView, setSearchView] = useState(viewKey);
	if (searchView !== viewKey) {
		setSearchView(viewKey);
		if (openedSearch?.view !== viewKey) setOpenedSearch(undefined);
	}
	// An email covers the field, and Back from it goes to the list, not to an
	// empty field.
	if (openedSearch && opensDetail) setOpenedSearch(undefined);
	const searchOpen = openedSearch?.view === viewKey && openedSearch;
	const closeSearch = useCallback(() => setOpenedSearch(undefined), []);
	const leaveSearch = useCallback(() => {
		setSearchInput("");
		closeSearch();
	}, [setSearchInput, closeSearch]);
	// The field would otherwise go with the last letter of a query it was shown
	// for, and the next letters would run the list's shortcuts. The desktop's
	// field is in the top bar and never goes.
	const changeSearch = useCallback(
		(query: string) => {
			setSearchInput(query);
			if (!isSinglePane) return;
			setOpenedSearch((opened) => opened ?? { view: viewKey, as: "field" });
		},
		[setSearchInput, isSinglePane, viewKey],
	);
	const goToSection = useGoToSection();
	const browsed = useBrowsedList();
	const openSearch = () => {
		const caret = {
			cursor: searchInput.length,
			focus: true,
			onHandled: () =>
				setOpenedSearch((opened) => opened && { ...opened, caret: undefined }),
		};
		// The outbox has no search of its own on a phone.
		if (browsed.list !== "outbox") {
			// Within the tap, or a phone does not bring up its keyboard.
			flushSync(() => setOpenedSearch({ view: viewKey, as: "screen", caret }));
			return;
		}
		setOpenedSearch({ view: MAIL_INBOX_ROUTE_ID, as: "screen", caret });
		goToSection("inbox");
	};

	const mailContextValue = {
		accounts,
		mailboxNameIndex,
		accountNameIndex,
		resultFolderIndex,
		// The committed local value is the source of truth for search; it is
		// mirrored to the URL for shareable links.
		searchQuery: committedQuery,
		searchInput,
		searchOpen,
		onCloseSearch: closeSearch,
		onLeaveSearch: leaveSearch,
		onSearchChange: changeSearch,
		intelligenceOpen,
		onToggleIntelligence: intelligenceOpen ? closePanel : openIntelligence,
		onOpenIntelligence: openIntelligence,
	};

	const shellChrome = {
		isSinglePane,
		isLoading: (isLoading && !isPageShown) || hasNoAccounts,
	};

	// The drawer shows it too, because it covers the page that does.
	const configFailure = isConfigError && (
		<FailureAlert
			className="mb-2 max-w-3xl"
			title="Couldn't load your account"
			error={whyItFailed(configError)}
			onRetry={() => {
				refetchConfig();
			}}
		/>
	);

	return (
		<MailContext.Provider value={mailContextValue}>
			<MailFreshnessProvider accounts={accounts}>
				<AppFrame
					places={
						!isLoading &&
						!isConfigError && (
							<MailSidebarAdapter accounts={accounts} offline={isOffline} />
						)
					}
					topBar={<MailTopBar accounts={accounts} />}
					hideTabBar={opensDetail}
					drawer={{
						title: "Folders",
						open: openPanel === "nav",
						onOpenChange: (open) => setOpenPanel(open ? "nav" : undefined),
						actions: <MailNavSettings />,
						children: (
							<>
								{configFailure}
								<MailNav accounts={accounts} onClose={closePanel} />
							</>
						),
					}}
					search={{
						label: "Search",
						icon: Search,
						current: searchOpen && searchOpen.as === "screen",
						onClick: openSearch,
					}}
					action={{
						label: "New message",
						icon: SquarePen,
						onClick: openCompose,
					}}
				>
					{isConfigError ? (
						<div className="h-full bg-card p-4 desktop:rounded-tl-xl">
							{configFailure}
						</div>
					) : (
						// Each list route mounts its own panes.
						<MailShellProvider chrome={shellChrome}>
							<Outlet />
						</MailShellProvider>
					)}
				</AppFrame>
				<KeyboardShortcutsPanel isOpen={showShortcuts} onClose={closePanel} />
			</MailFreshnessProvider>
		</MailContext.Provider>
	);
}
