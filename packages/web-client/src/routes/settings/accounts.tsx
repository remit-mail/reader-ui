import {
	accountDetailOperationsDeleteAccountMutation,
	configOperationsGetConfigOptions,
	configOperationsGetConfigQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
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
import { OnboardingWizard } from "../../components/onboarding/OnboardingWizard";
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
import { invalidateSidebar } from "../../lib/sidebar";
import type { SignInTask } from "../../lib/sign-in";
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
	/** The provider that sent the browser back. */
	provider: z.string().optional(),
	/** The account that was meant, when another mailbox came back */
	accountId: z.string().optional(),
});

export const Route = createFileRoute("/settings/accounts")({
	component: AccountsSettings,
	validateSearch: accountsSearchSchema,
});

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

	const [showAddWizard, setShowAddWizard] = useState(false);
	/** A provider's sign-in that a person does again, or for an account here. */
	const [signInTask, setSignInTask] = useState<SignInTask | undefined>(
		undefined,
	);
	const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
	const [focusSmtp, setFocusSmtp] = useState(false);
	const [deletingAccountId, setDeletingAccountId] = useState<string | null>(
		null,
	);

	const queryClient = useQueryClient();
	const goToSection = useGoToSection();
	const openSignedIn = useOpenSignedIn();
	const { collections } = useCalendars();

	const configQuery = useQuery(configOperationsGetConfigOptions());
	const { data: config, isPending, isError, error, refetch } = configQuery;
	const isOffline = useNoConnection(configQuery);

	const providers = config?.signInProviders ?? [];
	// The address stays as it is until the providers and accounts are read.
	const returnedFrom = providers.find(({ key }) => key === search.provider);
	// It can also share a part of what was asked. The account is there then, and
	// the person hears what is missing.
	const oauthError =
		search.oauthError ??
		(returnedFrom && search.missingServices ? "scope_not_granted" : undefined);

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

	// Handle ?connected — open what the provider shared
	useEffect(() => {
		if (!search.connected || oauthError || !returnedFrom) return;
		void openSignedIn(search.connected);
	}, [search.connected, oauthError, returnedFrom, openSignedIn]);

	// Handle ?oauthError — back to the sign-in with what went wrong, clear param
	useEffect(() => {
		if (!oauthError || !returnedFrom || !config) return;
		setSignInTask(
			failedSignInTask(
				returnedFrom,
				{
					...search,
					oauthError,
					accountId: search.accountId ?? search.connected,
				},
				config.accounts,
			),
		);
		navigate({
			search: {
				oauthError: undefined,
				connected: undefined,
				editAccountId: undefined,
				focusSmtp: undefined,
			},
			replace: true,
		});
	}, [search, oauthError, returnedFrom, config, navigate]);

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
	};

	const handleClosePanel = () => {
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
				isOpen={!!editingAccountId}
				account={accountToEdit}
				focusSmtp={focusSmtp}
				onClose={handleClosePanel}
			/>

			<RemoveAccountPrompt
				account={accountToDelete}
				providers={providers}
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
