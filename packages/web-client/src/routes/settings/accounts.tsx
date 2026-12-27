import {
	accountDetailOperationsDeleteAccountMutation,
	configOperationsGetConfigOptions,
	configOperationsGetConfigQueryKey,
	oAuthOperationsOauthStartMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	ACCOUNT_SERVICE_ROWS,
	Badge,
	Button,
	FailureAlert,
	Skeleton,
	WizardOverlay,
} from "@remit/ui";
import { Plus } from "@remit/ui/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import {
	type MicrosoftReturn,
	OnboardingWizard,
} from "../../components/onboarding/OnboardingWizard";
import { AccountFormPanel } from "../../components/settings/AccountFormPanel";
import { AccountItem } from "../../components/settings/AccountItem";
import { DangerZone } from "../../components/settings/DangerZone";
import { RemoveAccountPrompt } from "../../components/settings/RemoveAccountPrompt";
import { SettingsOffline } from "../../components/settings/SettingsOffline";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { AccountSignIn } from "../../components/sign-in/AccountSignIn";
import { failedSignInTask } from "../../components/sign-in/failed-sign-in";
import { useCalendars } from "../../hooks/calendar/useCalendars";
import { useNoConnection } from "../../hooks/useNoConnection";
import {
	redirectStallMessage,
	useRedirectEnded,
} from "../../hooks/useRedirectEnded";
import { useReturnFromRedirect } from "../../hooks/useReturnFromRedirect";
import { invalidateSidebar } from "../../lib/sidebar";
import {
	isOldMicrosoft,
	MICROSOFT,
	type SignInTask,
	signInProvidersOf,
} from "../../lib/sign-in";
import { useGoToSection, useOpenSignedIn } from "../../routing";
import { accountsHelp } from "./-shared/help-copy";

const accountsSearchSchema = z.object({
	editAccountId: z.string().optional(),
	focusSmtp: z.boolean().optional(),
	/** Set by the backend redirect after a successful OAuth callback */
	connected: z.string().optional(),
	/** Set by the backend redirect when the OAuth flow fails */
	oauthError: z.string().optional(),
	oauthEmail: z.string().optional(),
	missingServices: z.string().optional(),
	/** The provider that sent the browser back. An older server leaves it out. */
	provider: z.string().optional(),
	/** The account that was meant, when another mailbox came back */
	accountId: z.string().optional(),
});

export const Route = createFileRoute("/settings/accounts")({
	component: AccountsSettings,
	validateSearch: accountsSearchSchema,
});

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/**
 * Map an OAuth error code from the `?oauthError` query param to a
 * human-readable message shown to the user.
 *
 * Exported for unit tests.
 */
export function mapOauthError(code: string): string {
	const lower = code.toLowerCase();

	if (lower === "access_denied") {
		return "You cancelled the sign-in.";
	}

	if (lower === "scope_not_granted") {
		return "Microsoft did not grant access to every service you picked. Sign in again and accept each permission Microsoft asks for.";
	}

	if (
		lower === "consent_required" ||
		lower.includes("admin_consent") ||
		lower.includes("interaction_required")
	) {
		return "Your organisation's admin needs to approve Remit. Ask your IT admin to grant the required permissions.";
	}

	// IMAP disabled hint — the backend surfaces this when XOAUTH2 login
	// fails because IMAP is not enabled in the Microsoft 365 tenant settings.
	if (lower.includes("imap_disabled") || lower.includes("imap disabled")) {
		return "IMAP is disabled for this account. Ask your admin to enable IMAP access in the Microsoft 365 admin centre.";
	}

	return `Sign-in failed: ${code}. Please try again.`;
}

const joinServices = (labels: string[]): string =>
	labels.length > 1
		? `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`
		: (labels[0] ?? "");

export function scopeRefusalReturn(
	refusal: { oauthEmail?: string; missingServices?: string },
	accounts: Pick<
		RemitImapAccountResponse,
		"email" | "authType" | "signIn" | "syncedServices"
	>[],
): MicrosoftReturn {
	const named = (refusal.missingServices ?? "").split(",");
	const missing = ACCOUNT_SERVICE_ROWS.filter((row) => named.includes(row.id));
	const email = refusal.oauthEmail;
	const existing = email
		? accounts.find(
				(account) =>
					isOldMicrosoft(account) &&
					account.email.toLowerCase() === email.toLowerCase(),
			)
		: undefined;
	const labels = joinServices(missing.map((row) => row.label));
	const message =
		missing.length === 0
			? mapOauthError("scope_not_granted")
			: `Microsoft did not grant access to ${labels}. Sign in again and accept the ${labels} ${missing.length > 1 ? "permissions" : "permission"} when Microsoft asks.`;
	const services = existing
		? ACCOUNT_SERVICE_ROWS.filter(
				(row) =>
					existing.syncedServices.includes(row.id) ||
					missing.some((service) => service.id === row.id),
			).map((row) => row.id)
		: undefined;
	return { kind: "refused", message, email, services, reconnect: !!existing };
}

/** True when the account needs re-authentication via the OAuth flow. */
function needsReauth(account: RemitImapAccountResponse): boolean {
	return account.connectionState === "reauth_required";
}

/* ------------------------------------------------------------------ */
/* Loading skeleton                                                   */
/* ------------------------------------------------------------------ */

const LoadingSkeleton = () => (
	<div
		className="space-y-3"
		role="status"
		aria-busy="true"
		aria-label="Loading accounts"
	>
		{(["skeleton-0", "skeleton-1"] as const).map((key) => (
			<div key={key} className="rounded-md border border-border bg-card p-4">
				<div className="flex items-center gap-3">
					<Skeleton className="size-10 rounded-full" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-4 w-1/3" />
						<Skeleton className="h-3 w-2/3" />
					</div>
				</div>
			</div>
		))}
	</div>
);

/* ------------------------------------------------------------------ */
/* Page component                                                     */
/* ------------------------------------------------------------------ */

function AccountsSettings() {
	const search = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });

	const [showForm, setShowForm] = useState(false);
	const [showAddWizard, setShowAddWizard] = useState(false);
	const [microsoftReturn, setMicrosoftReturn] = useState<
		MicrosoftReturn | undefined
	>(undefined);
	/** A provider's sign-in that a person does again, or for an account here. */
	const [signInTask, setSignInTask] = useState<SignInTask | undefined>(
		undefined,
	);
	const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
	const [focusSmtp, setFocusSmtp] = useState(false);
	const [deletingAccountId, setDeletingAccountId] = useState<string | null>(
		null,
	);
	/** Error message shown when the OAuth flow returned an error */
	const [oauthErrorMessage, setOauthErrorMessage] = useState<string | null>(
		null,
	);
	/** Which account is currently being reconnected via OAuth */
	const [reconnectingAccountId, setReconnectingAccountId] = useState<
		string | null
	>(null);

	const queryClient = useQueryClient();
	const goToSection = useGoToSection();
	const openSignedIn = useOpenSignedIn();
	const { collections } = useCalendars();

	const configQuery = useQuery(configOperationsGetConfigOptions());
	const { data: config, isPending, isError, error, refetch } = configQuery;
	const isOffline = useNoConnection(configQuery);

	const providers = signInProvidersOf(config);
	const returnedFrom = providers.find(({ key }) => key === search.provider);
	// The address stays as it is until the accounts are read, also when that has
	// to be tried again.
	const awaitsProvider = Boolean(search.provider && !config);

	// Handle ?editAccountId deep-link
	useEffect(() => {
		if (!search.editAccountId) return;
		setEditingAccountId(search.editAccountId);
		setFocusSmtp(!!search.focusSmtp);
		navigate({
			search: {
				...search,
				editAccountId: undefined,
				focusSmtp: undefined,
			},
			replace: true,
		});
	}, [search, navigate]);

	// Handle ?connected — open what the provider shared, or say what it left out.
	// Microsoft's own button shows what Microsoft granted. Both clear the param
	useEffect(() => {
		if (!search.connected || awaitsProvider) return;
		if (returnedFrom && !search.missingServices) {
			void openSignedIn(search.connected);
			return;
		}
		if (returnedFrom) {
			setSignInTask(
				failedSignInTask(
					returnedFrom,
					{
						oauthError: "scope_not_granted",
						accountId: search.connected,
						missingServices: search.missingServices,
					},
					config?.accounts ?? [],
				),
			);
		} else {
			setMicrosoftReturn({ kind: "connected", accountId: search.connected });
			setShowAddWizard(true);
			queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
		}
		navigate({
			search: {
				connected: undefined,
				oauthError: undefined,
				editAccountId: undefined,
				focusSmtp: undefined,
			},
			replace: true,
		});
	}, [
		search.connected,
		search.missingServices,
		config,
		awaitsProvider,
		returnedFrom,
		openSignedIn,
		navigate,
		queryClient,
	]);

	// Handle ?oauthError — show human-readable error, clear param
	useEffect(() => {
		if (!search.oauthError || awaitsProvider) return;
		const refusedScope = search.oauthError === "scope_not_granted";
		if (refusedScope && !config && !isError) return;
		setReconnectingAccountId(null);
		if (returnedFrom) {
			setSignInTask(
				failedSignInTask(
					returnedFrom,
					{ ...search, oauthError: search.oauthError },
					config?.accounts ?? [],
				),
			);
		} else if (refusedScope) {
			setMicrosoftReturn(
				scopeRefusalReturn(
					{
						oauthEmail: search.oauthEmail,
						missingServices: search.missingServices,
					},
					config?.accounts ?? [],
				),
			);
			setShowAddWizard(true);
		} else {
			setOauthErrorMessage(mapOauthError(search.oauthError));
		}
		navigate({
			search: {
				oauthError: undefined,
				connected: undefined,
				editAccountId: undefined,
				focusSmtp: undefined,
			},
			replace: true,
		});
	}, [search, awaitsProvider, returnedFrom, config, isError, navigate]);

	// Microsoft may hand the finished sign-in back to a different window than the
	// one that started it, so a reconnect can complete without this page ever
	// seeing the callback. Once one has been sent off, every look at this window
	// re-reads the accounts, and the card states what the server says rather
	// than what this window last saw.
	useReturnFromRedirect(reconnectingAccountId !== null, () => {
		queryClient.invalidateQueries({
			queryKey: configOperationsGetConfigQueryKey(),
		});
	});

	// The account no longer asking to be re-authenticated is the reconnect
	// landing, wherever it was finished, and that is what the watch above was
	// waiting for. A muted or otherwise unhealthy account still counts: the
	// reconnect answered, whatever else is true of the account.
	// An account that has left the config entirely ends it too: there is nothing
	// left to reconnect and nothing left to watch for.
	useEffect(() => {
		if (!reconnectingAccountId || !config) return;
		const account = config.accounts.find(
			(candidate) => candidate.accountId === reconnectingAccountId,
		);
		if (!account || !needsReauth(account)) setReconnectingAccountId(null);
	}, [config, reconnectingAccountId]);

	// A redirect that ends without the reconnect landing — Back out of the
	// consent screen, or an `assign` that never navigates — leaves an account
	// that still asks to be re-authenticated, so the watch above has nothing to
	// clear the latch on and the button would read "Redirecting…" for good. This
	// window being back is the evidence the redirect is over, whatever it
	// decided, and the control it left behind is live again. A redirect that
	// never took the window has no such evidence coming, so the stall says so
	// rather than handing back a button that looks like nothing happened.
	const markReconnectStarted = useRedirectEnded((end) => {
		setReconnectingAccountId(null);
		if (end === "stalled")
			setOauthErrorMessage(redirectStallMessage(MICROSOFT.name));
	});

	const reconnectMutation = useMutation({
		...oAuthOperationsOauthStartMutation(),
		onSuccess: (data) => {
			markReconnectStarted();
			window.location.assign(data.authorizationUrl);
		},
		onError: (err) => {
			setOauthErrorMessage(
				err instanceof Error ? err.message : "Failed to start reconnect",
			);
			setReconnectingAccountId(null);
		},
	});

	const deleteMutation = useMutation({
		...accountDetailOperationsDeleteAccountMutation(),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
			void invalidateSidebar(queryClient);
			setDeletingAccountId(null);
		},
	});

	const accountToDelete = config?.accounts.find(
		(a) => a.accountId === deletingAccountId,
	);

	const accountToEdit = config?.accounts.find(
		(a) => a.accountId === editingAccountId,
	);

	const calendarsOf = (accountId: string | undefined) =>
		collections.filter((calendar) => calendar.accountId === accountId);

	const closeSignIn = () => {
		setShowAddWizard(false);
		setSignInTask(undefined);
		setMicrosoftReturn(undefined);
	};

	const handleClosePanel = () => {
		setShowForm(false);
		setShowAddWizard(false);
		setEditingAccountId(null);
		setFocusSmtp(false);
	};

	return (
		<SettingsPage
			activeId="accounts"
			title="Accounts"
			description="Remit checks every account. Muted ones just stay out of unified views."
			help={accountsHelp}
		>
			{oauthErrorMessage && (
				<FailureAlert
					data-testid="oauth-error-banner"
					title={oauthErrorMessage}
					onDismiss={() => setOauthErrorMessage(null)}
				/>
			)}

			<div className="flex items-center justify-between">
				<Badge variant="secondary">
					{isPending || isError
						? "accounts"
						: `${config.accounts.length} ${config.accounts.length === 1 ? "account" : "accounts"}`}
				</Badge>
				<Button size="sm" onClick={() => setShowAddWizard(true)}>
					<Plus />
					Add account
				</Button>
			</div>

			{isOffline ? (
				<SettingsOffline />
			) : isPending ? (
				<LoadingSkeleton />
			) : isError ? (
				<FailureAlert
					title="Couldn't load accounts"
					error={error}
					onRetry={() => {
						refetch();
					}}
				/>
			) : config.accounts.length === 0 ? (
				<div
					className="py-12 text-dense text-muted-foreground"
					data-testid="accounts-empty"
				>
					<p className="mb-3">No accounts configured.</p>
					<Button size="sm" onClick={() => setShowAddWizard(true)}>
						<Plus />
						Add your first account
					</Button>
				</div>
			) : (
				<div className="space-y-3">
					{config.accounts.map((account) => (
						<AccountItem
							key={account.accountId}
							account={account}
							providers={providers}
							calendars={calendarsOf(account.accountId)}
							// The mutation settling does not mean the window has gone anywhere:
							// `assign` leaves the page here while the browser fetches Microsoft's
							// page. The busy state rides the latch instead, which only clears on
							// evidence — the server saying the account no longer needs re-auth,
							// or the start call failing.
							reconnecting={reconnectingAccountId === account.accountId}
							onReconnect={() => {
								setReconnectingAccountId(account.accountId);
								reconnectMutation.mutate({
									path: { provider: MICROSOFT.key },
									body: {
										email: account.email,
										services: account.syncedServices,
									},
								});
							}}
							onSignIn={setSignInTask}
							onEdit={() => setEditingAccountId(account.accountId)}
							onChooseCalendars={() => goToSection("calendars")}
							onRemove={() => setDeletingAccountId(account.accountId)}
						/>
					))}
				</div>
			)}

			{signInTask?.account && (
				<AccountSignIn
					task={signInTask}
					onClose={closeSignIn}
					onConnected={openSignedIn}
				/>
			)}

			{(showAddWizard || (signInTask && !signInTask.account)) && (
				<WizardOverlay label="Add an account">
					<OnboardingWizard
						skipWelcome
						signInTask={signInTask}
						onSignedIn={openSignedIn}
						microsoftReturn={microsoftReturn}
						onComplete={() => {
							closeSignIn();
							queryClient.invalidateQueries({
								queryKey: configOperationsGetConfigQueryKey(),
							});
						}}
						onCancel={closeSignIn}
					/>
				</WizardOverlay>
			)}

			{/* Add/Edit Form Panel */}
			<AccountFormPanel
				key={accountToEdit?.accountId}
				isOpen={showForm || !!editingAccountId}
				account={accountToEdit}
				focusSmtp={focusSmtp}
				onClose={handleClosePanel}
			/>

			<RemoveAccountPrompt
				account={accountToDelete}
				hasCalendars={calendarsOf(accountToDelete?.accountId).length > 0}
				isBusy={deleteMutation.isPending}
				onConfirm={() => {
					if (!deletingAccountId) return;
					deleteMutation.mutate({ path: { accountId: deletingAccountId } });
				}}
				onCancel={() => setDeletingAccountId(null)}
			/>

			<DangerZone />
		</SettingsPage>
	);
}
