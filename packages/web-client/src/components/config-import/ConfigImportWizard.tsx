/**
 * Importing a configuration file, end to end (#1021 stage 5).
 *
 * The walk is: pick a file, dry-run it (`mode: validate`, which writes nothing
 * and returns the report an apply would), read the per-item verdicts, settle a
 * 409 against a non-empty instance, apply, then hand over the credentials the
 * file deliberately does not carry — a password for a password account, a fresh
 * Microsoft grant for an OAuth one. The folders IMAP has not produced yet are
 * named at the end, because they are waiting rather than lost.
 *
 * The step is component state and not URL state. The picked file is a `File`
 * handle that no reload can bring back, so a step in the address would restore
 * a screen with nothing behind it (url-state.md R6) — the same reason
 * `OnboardingWizard` keeps its own step in state.
 */

import {
	accountDetailOperationsUpdateAccountMutation,
	configOperationsGetConfigOptions,
	configOperationsGetConfigQueryKey,
	configOperationsImportConfigMutation,
	oAuthOperationsOauthStartMutation,
	syncOperationsTriggerSyncMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapConfigImportReport,
} from "@remit/api-http-client/types.gen.ts";
import { Button, FailureAlert, stepsAround } from "@remit/ui";
import { Server } from "@remit/ui/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
import {
	redirectStallMessage,
	useRedirectEnded,
} from "../../hooks/useRedirectEnded";
import { useReturnFromRedirect } from "../../hooks/useReturnFromRedirect";
import type { SecurityMode } from "../../lib/autodiscovery";
import {
	type ConfigDocument,
	type FailureCopy,
	groupReportSections,
	type PendingFolder,
	pendingFolders,
	readConfigText,
	readFailure,
	sectionResults,
	WRITE_FAILURE_CODE,
	writeFailure,
} from "../../lib/config-import";
import { invalidateSidebar } from "../../lib/sidebar";
import {
	MICROSOFT,
	mailSignInOf,
	providerOf,
	signInProvidersOf,
	signInTask,
} from "../../lib/sign-in";
import {
	ConnectionTestStep,
	CredentialsStep,
	type ServerConfig,
} from "../onboarding/credential-steps";
import type { Flow } from "../onboarding/FlowStep";
import {
	deriveUseDifferentSmtpCreds,
	isPasswordRequiredRefusal,
} from "../settings/account-form-helpers";
import { ProviderSignInStep } from "../sign-in/ProviderSignInStep";
import {
	type ChosenFile,
	IMPORT_STEPS,
	type ImportedAccount,
	StepAccountReconnectMicrosoft,
	StepChooseFile,
	StepCredentialsOverview,
	StepDryRunReport,
	StepFileRejected,
	StepPartialImport,
	StepPendingFolders,
} from "./steps";

type Step =
	| "file"
	| "rejected"
	| "review"
	| "partial"
	| "credentials"
	| "account-password"
	| "account-test"
	| "account-oauth"
	| "folders";

/** The entry of the step list each screen belongs to. */
const STEP_INDEX: Record<Step, number> = {
	file: 0,
	rejected: 0,
	review: 1,
	partial: 1,
	credentials: 2,
	"account-password": 2,
	"account-test": 2,
	"account-oauth": 2,
	folders: 3,
};

const securityOf = (tls: boolean, startTls: boolean): SecurityMode =>
	tls ? "tls" : startTls ? "starttls" : "none";

const serverOf = (account: RemitImapAccountResponse): ServerConfig => ({
	host: account.imapHost,
	port: account.imapPort,
	security: securityOf(account.imapTls, account.imapStartTls),
});

const smtpOf = (account: RemitImapAccountResponse): ServerConfig => ({
	host: account.smtpHost,
	port: account.smtpPort,
	security: securityOf(account.smtpTls, account.smtpStartTls),
});

/**
 * The login an account sends with, when that is another one. With sending
 * turned off too: the server asks for its password all the same.
 */
const smtpLoginOf = (
	account: RemitImapAccountResponse,
): { username: string; host: string; isOff: boolean } | undefined =>
	account.smtpHost.trim() && deriveUseDifferentSmtpCreds(account)
		? {
				username: account.smtpUsername,
				host: account.smtpHost,
				isOff: !account.smtpEnabled,
			}
		: undefined;

const hostKey = (host: string): string => host.trim().toLowerCase();

/**
 * Whether an import left the server and the login for sending as they were. The
 * server then keeps the password it has for them.
 */
const sendsAsBefore = (
	account: RemitImapAccountResponse,
	before: RemitImapAccountResponse | undefined,
): boolean =>
	before !== undefined &&
	hostKey(before.smtpHost) === hostKey(account.smtpHost) &&
	before.smtpPort === account.smtpPort &&
	before.smtpTls === account.smtpTls &&
	before.smtpUsername.trim() === account.smtpUsername.trim();

/**
 * An account the import landed, as the credentials screen reads it.
 *
 * `connectionState` is the server's eventual truth and not this screen's: the
 * import writes `credentials_missing`, and only the imap worker clears it, on
 * its next connection, minutes later. Reading readiness off that field alone
 * left an account the reader had just signed in to sitting red with an "Enter
 * password" button, so a credential this wizard verified and stored counts here
 * and the field catches up behind it.
 */
const asImportedAccount = (
	account: RemitImapAccountResponse,
	failure: string | undefined,
	verified: boolean,
): ImportedAccount => {
	const signIn = mailSignInOf(account);
	const waiting =
		!verified &&
		(signIn
			? signIn.state === "Ended"
			: account.connectionState === "credentials_missing");
	return {
		accountId: account.accountId,
		address: account.email,
		displayName: account.displayName?.trim() || account.email,
		provider: signIn?.name,
		server: account.imapHost && `${account.imapHost}:${account.imapPort}`,
		state: failure ? "failed" : waiting ? "needed" : "entered",
		failure,
	};
};

const errorText = (error: unknown, fallback: string): string => {
	if (error instanceof Error) return error.message;
	if (typeof error === "object" && error !== null) {
		const message = (error as { message?: unknown }).message;
		if (typeof message === "string") return message;
	}
	return fallback;
};

export interface ConfigImportWizardProps {
	/**
	 * Leaving the wizard. `imported` only where an apply actually wrote — an
	 * abandoned 409 and a wizard closed on a rejected file are both `abandoned`,
	 * so nothing downstream records an import that never happened.
	 */
	onDone: (outcome: "imported" | "abandoned") => void;
}

export function ConfigImportWizard({ onDone }: ConfigImportWizardProps) {
	useHoldUpdates();
	const queryClient = useQueryClient();

	const [step, setStep] = useState<Step>("file");
	const [dragging, setDragging] = useState(false);
	const [readingFile, setReadingFile] = useState(false);
	const [file, setFile] = useState<ChosenFile | undefined>(undefined);
	const [document, setDocument] = useState<ConfigDocument | undefined>(
		undefined,
	);
	const [readFailureCopy, setReadFailureCopy] = useState<
		FailureCopy | undefined
	>(undefined);
	const [report, setReport] = useState<RemitImapConfigImportReport | undefined>(
		undefined,
	);
	const [needingCredentials, setNeedingCredentials] = useState<string[]>([]);
	/** Accounts this wizard signed in and stored a credential for. */
	const [verifiedAccountIds, setVerifiedAccountIds] = useState<string[]>([]);
	const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
	const [credentials, setCredentials] = useState({
		username: "",
		password: "",
		smtpPassword: "",
	});
	const [accountFailures, setAccountFailures] = useState<
		Record<string, string>
	>({});
	const [overviewError, setOverviewError] = useState<string | undefined>(
		undefined,
	);
	const [reconnectingAccountId, setReconnectingAccountId] = useState<
		string | null
	>(null);
	const [importedFolders, setImportedFolders] = useState<PendingFolder[]>([]);

	/** As they were before the import, to tell what it changed. */
	const [accountsBefore, setAccountsBefore] = useState<
		RemitImapAccountResponse[] | undefined
	>(undefined);

	const {
		data: config,
		error: configError,
		refetch: readConfigAgain,
	} = useQuery(configOperationsGetConfigOptions());

	const accountsById = useMemo(() => {
		const index = new Map<string, RemitImapAccountResponse>();
		for (const account of config?.accounts ?? []) {
			index.set(account.accountId, account);
		}
		return index;
	}, [config]);

	const accounts: ImportedAccount[] = useMemo(
		() =>
			needingCredentials
				.map((accountId) => accountsById.get(accountId))
				.filter((account): account is RemitImapAccountResponse => !!account)
				.map((account) =>
					asImportedAccount(
						account,
						accountFailures[account.accountId],
						verifiedAccountIds.includes(account.accountId),
					),
				),
		[needingCredentials, accountsById, accountFailures, verifiedAccountIds],
	);

	const activeAccount = activeAccountId
		? accountsById.get(activeAccountId)
		: undefined;
	const ownSmtpLogin = activeAccount && smtpLoginOf(activeAccount);
	const keepsSmtpPassword =
		activeAccount !== undefined &&
		ownSmtpLogin !== undefined &&
		sendsAsBefore(
			activeAccount,
			accountsBefore?.find(({ accountId }) => accountId === activeAccountId),
		);
	const smtpLogin = keepsSmtpPassword ? undefined : ownSmtpLogin;
	const activePosition = activeAccountId
		? needingCredentials.indexOf(activeAccountId) + 1
		: 0;

	const importMutation = useMutation({
		...configOperationsImportConfigMutation(),
	});
	const updateAccount = useMutation({
		...accountDetailOperationsUpdateAccountMutation(),
	});
	const triggerSync = useMutation(syncOperationsTriggerSyncMutation());
	// No meta: `POST /oauth/microsoft/start` declares no refusal. It answers 5xx
	// when the tenant secret is missing, which must reach the fatal page rather
	// than a wizard banner, and a transport failure is soft already — which is
	// the failure the reconnect screen's own error line renders.
	const oauthStart = useMutation(oAuthOperationsOauthStartMutation());

	// Microsoft hands the finished sign-in back to whichever window the platform
	// picks, which need not be this one. Every return to this window re-reads the
	// accounts, so a row states what the server says rather than what this window
	// last saw.
	useReturnFromRedirect(reconnectingAccountId !== null, () => {
		queryClient.invalidateQueries({
			queryKey: configOperationsGetConfigQueryKey(),
		});
		setReconnectingAccountId(null);
	});

	const markRedirectStarted = useRedirectEnded((end) => {
		setReconnectingAccountId(null);
		if (end === "stalled")
			setOverviewError(redirectStallMessage(MICROSOFT.name));
	});

	const handleChoose = useCallback((picked: File) => {
		setDragging(false);
		setReadingFile(true);
		setFile({ name: picked.name, size: picked.size });
		setReadFailureCopy(undefined);
		setDocument(undefined);
		setNeedingCredentials([]);
		picked
			.text()
			.then((text) => readConfigText(picked.name, picked.size, text))
			.then((result) => {
				setReadingFile(false);
				if (!result.ok) {
					setReadFailureCopy(result.failure);
					return;
				}
				setDocument(result.document);
			})
			.catch((cause: unknown) => {
				setReadingFile(false);
				setReadFailureCopy({
					title: "That file could not be read",
					explanation: `The browser could not read ${picked.name} from disk, so nothing was sent.`,
					fix: "Check the file is still there and try again.",
					raw: errorText(cause, "the file read was refused"),
				});
			});
	}, []);

	const runImport = useCallback(
		(mode: "validate" | "apply") => {
			if (!document) return;
			// A retry compares with what was there before the first try.
			if (mode === "apply")
				setAccountsBefore((before) => before ?? config?.accounts);
			importMutation.mutate(
				{ body: { mode, onExisting: "merge", document } },
				{
					onSuccess: (answer) => {
						setReport(answer);
						if (readFailure(answer)) {
							setStep("rejected");
							return;
						}
						if (mode === "validate") {
							setStep("review");
							return;
						}
						// An import names only the accounts it made itself, so a retry
						// leaves out the ones the stopped import already made.
						const needing = [
							...new Set([
								...needingCredentials,
								...answer.accountsNeedingCredentials,
							]),
						];
						setNeedingCredentials(needing);
						if (writeFailure(answer)) {
							setStep("partial");
							return;
						}
						setImportedFolders(pendingFolders(answer));
						// Not shown until it is read again: it is from before the import.
						void queryClient.resetQueries({
							queryKey: configOperationsGetConfigQueryKey(),
						});
						void invalidateSidebar(queryClient);
						if (needing.length > 0) {
							setStep("credentials");
							return;
						}
						setStep("folders");
					},
					onError: (cause: unknown) => {
						const raw = errorText(cause, "POST /config/import failed");
						setReadFailureCopy(
							mode === "validate"
								? {
										title: "The import could not be sent",
										explanation:
											"The request to this instance failed before it produced a report, so nothing was written.",
										fix: "Check your connection and try again.",
										raw,
									}
								: {
										title: "The import ended without a report",
										explanation:
											"Some or all of the file may have been written. This page can't tell.",
										fix: "Check your connection, then import the same file again.",
										raw,
									},
						);
						setStep("file");
					},
				},
			);
		},
		[config, document, importMutation, needingCredentials, queryClient],
	);

	const openAccount = useCallback(
		(account: ImportedAccount) => {
			setActiveAccountId(account.accountId);
			setOverviewError(undefined);
			if (account.provider) {
				setStep("account-oauth");
				return;
			}
			const stored = accountsById.get(account.accountId);
			setCredentials({
				username: stored?.username || account.address,
				password: "",
				smtpPassword: "",
			});
			setStep("account-password");
		},
		[accountsById],
	);

	const handleCredentialsVerified = useCallback(() => {
		if (!activeAccountId) return;
		updateAccount.mutate(
			{
				path: { accountId: activeAccountId },
				body: {
					password: credentials.password,
					smtpPassword: smtpLogin && credentials.smtpPassword,
					isActive: true,
				},
			},
			{
				onSuccess: () => {
					triggerSync.mutate({ path: { accountId: activeAccountId } });
					setVerifiedAccountIds((ids) =>
						ids.includes(activeAccountId) ? ids : [...ids, activeAccountId],
					);
					setAccountFailures((failures) => {
						const next = { ...failures };
						delete next[activeAccountId];
						return next;
					});
					queryClient.invalidateQueries({
						queryKey: configOperationsGetConfigQueryKey(),
					});
					setCredentials({ username: "", password: "", smtpPassword: "" });
					setActiveAccountId(null);
					setStep("credentials");
				},
				onError: (cause: unknown) => {
					setAccountFailures((failures) => ({
						...failures,
						[activeAccountId]: errorText(
							cause,
							"The password was verified but could not be stored. Try again.",
						),
					}));
					// The server has no password for sending to keep.
					if (keepsSmtpPassword && isPasswordRequiredRefusal(cause))
						setAccountsBefore((before) =>
							before?.filter(({ accountId }) => accountId !== activeAccountId),
						);
					// Back to the fields, which still hold what was typed.
					setStep("account-password");
				},
			},
		);
	}, [
		activeAccountId,
		credentials.password,
		credentials.smtpPassword,
		keepsSmtpPassword,
		smtpLogin,
		queryClient,
		triggerSync,
		updateAccount,
	]);

	const startReconnect = useCallback(() => {
		if (!activeAccount) return;
		setReconnectingAccountId(activeAccount.accountId);
		oauthStart.mutate(
			{
				path: { provider: MICROSOFT.key },
				body: { email: activeAccount.email },
			},
			{
				onSuccess: (data) => {
					markRedirectStarted();
					window.location.assign(data.authorizationUrl);
				},
				onError: (cause: unknown) => {
					setReconnectingAccountId(null);
					setAccountFailures((failures) => ({
						...failures,
						[activeAccount.accountId]: errorText(
							cause,
							"Microsoft sign-in could not be started.",
						),
					}));
					setActiveAccountId(null);
					setStep("credentials");
				},
			},
		);
	}, [activeAccount, markRedirectStarted, oauthStart]);

	const handleChangeCredentials = useCallback(
		(username: string, password: string, smtpPassword: string) =>
			setCredentials({ username, password, smtpPassword }),
		[],
	);

	/**
	 * What is still waiting when the wizard finishes: the warnings the apply
	 * produced, plus whatever the binder has not resolved since — `pendingImport`
	 * on GET /config is the live answer, and the warnings name which setting each
	 * path belongs to.
	 */
	const foldersStillPending: PendingFolder[] = useMemo(() => {
		const live = config?.pendingImport?.folderPaths;
		if (!live) return importedFolders;
		const named = new Set(live);
		const known = importedFolders.filter((folder) => named.has(folder.path));
		const unnamed = live
			.filter((path) => !importedFolders.some((folder) => folder.path === path))
			.map((path) => ({ path, waitingFor: "An imported setting" }));
		return [...known, ...unnamed];
	}, [config, importedFolders]);

	const goToFile = useCallback(() => {
		setReport(undefined);
		setReadFailureCopy(undefined);
		setFile(undefined);
		setDocument(undefined);
		setStep("file");
	}, []);

	const backToAccounts = () => {
		setActiveAccountId(null);
		setStep("credentials");
	};

	const activeStep = STEP_INDEX[step];
	const applied = report?.applied === true;
	const applying =
		importMutation.isPending && importMutation.variables.body.mode === "apply";
	// Until the server answers, nothing here can say what the import wrote or
	// whether a password was stored.
	const writing = applying || updateAccount.isPending;
	const flow: Flow = {
		title: "Import a config file",
		steps: stepsAround(
			IMPORT_STEPS,
			activeStep,
			writing || (applied && activeStep > 1),
		),
		activeStep,
		onStepChange: (index) => {
			if (index === 0) goToFile();
			if (index === 2 && !writing) backToAccounts();
		},
		onExit: writing
			? undefined
			: () => onDone(applied ? "imported" : "abandoned"),
	};

	switch (step) {
		case "file":
			return (
				<StepChooseFile
					flow={flow}
					state={
						readingFile
							? "reading"
							: importMutation.isPending
								? "checking"
								: dragging
									? "dragging"
									: "idle"
					}
					file={file}
					ready={document !== undefined}
					failure={readFailureCopy}
					onChoose={handleChoose}
					onDragStateChange={setDragging}
					onNext={() => runImport("validate")}
				/>
			);

		case "rejected":
			return (
				<StepFileRejected
					flow={flow}
					failure={
						(report && readFailure(report)) ??
						readFailureCopy ?? {
							title: "The file could not be imported",
							explanation: "The import was refused and nothing was written.",
							fix: "Re-export the configuration and try again.",
							raw: "no error was reported",
						}
					}
					onBack={goToFile}
				/>
			);

		case "review":
			return (
				<StepDryRunReport
					flow={flow}
					sections={groupReportSections(report?.items ?? [])}
					fileName={file?.name ?? "the config file"}
					warnings={[
						"This preview merges into the configuration already here. Existing accounts get the file's server settings, and an account whose server changes may need its password again. Nothing changes until you apply.",
						...(report?.warnings ?? []).map((warning) => warning.message),
					]}
					applying={applying}
					onBack={goToFile}
					onNext={() => runImport("apply")}
				/>
			);

		case "partial": {
			if (!report) return <StepMissingReport onBack={goToFile} />;
			const failed = writeFailure(report);
			return (
				<StepPartialImport
					flow={flow}
					results={sectionResults(report)}
					message={failed?.message ?? "The import stopped before it finished."}
					raw={`${failed?.code ?? WRITE_FAILURE_CODE}: ${failed?.message ?? "no message"}`}
					nothingLanded={!report.applied}
					applying={applying}
					onBack={goToFile}
					onNext={() => runImport("apply")}
				/>
			);
		}

		case "credentials":
			return (
				<StepCredentialsOverview
					flow={flow}
					accounts={config && accounts}
					readFailure={
						configError
							? { error: configError, onRetry: () => void readConfigAgain() }
							: undefined
					}
					busyAccountId={reconnectingAccountId ?? undefined}
					error={overviewError}
					onOpen={openAccount}
					// No way back: the apply has run, and the step behind this one is the
					// dry run whose primary action would apply the same file again to an
					// instance that is no longer empty.
					onNext={() => setStep("folders")}
				/>
			);

		case "account-password":
			if (!activeAccount) {
				return <StepMissingAccount onBack={() => onDone("abandoned")} />;
			}
			return (
				<CredentialsStep
					flow={flow}
					title={`Sign in to ${activeAccount.email}`}
					subtitle={`Account ${activePosition} of ${needingCredentials.length} · ${activeAccount.imapHost}:${activeAccount.imapPort}`}
					email={activeAccount.email}
					username={credentials.username}
					password={credentials.password}
					smtpLogin={smtpLogin}
					smtpPassword={credentials.smtpPassword}
					error={accountFailures[activeAccount.accountId]}
					continueLabel="Test and continue"
					notice={
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<Server className="size-3.5" />
							Server settings came from the config file — edit them in Settings
							if they are wrong.
						</div>
					}
					onContinue={() => setStep("account-test")}
					onBack={backToAccounts}
					onChange={handleChangeCredentials}
				/>
			);

		case "account-test":
			if (!activeAccount) {
				return <StepMissingAccount onBack={() => onDone("abandoned")} />;
			}
			return (
				<ConnectionTestStep
					flow={flow}
					email={activeAccount.email}
					imapConfig={serverOf(activeAccount)}
					smtpConfig={smtpOf(activeAccount)}
					smtpUntested={
						activeAccount.smtpHost && !activeAccount.smtpEnabled
							? "Turned off"
							: keepsSmtpPassword
								? "Its password stays the same"
								: undefined
					}
					username={credentials.username}
					password={credentials.password}
					smtpCredentials={
						smtpLogin && {
							username: smtpLogin.username,
							password: credentials.smtpPassword,
						}
					}
					credentialsBackLabel="Back to the password"
					serversBackLabel="Back to the password"
					successLabel="Save and continue"
					onSuccess={handleCredentialsVerified}
					onBackToCredentials={() => setStep("account-password")}
					onBackToServers={() => setStep("account-password")}
				/>
			);

		case "account-oauth":
			if (!activeAccount) {
				return <StepMissingAccount onBack={() => onDone("abandoned")} />;
			}
			if (activeAccount.signIn)
				return (
					<ProviderSignInStep
						flow={flow}
						task={signInTask(
							providerOf(activeAccount.signIn, signInProvidersOf(config)),
							activeAccount,
						)}
						onBack={backToAccounts}
						onConnected={backToAccounts}
					/>
				);
			return (
				<StepAccountReconnectMicrosoft
					flow={flow}
					account={asImportedAccount(
						activeAccount,
						accountFailures[activeAccount.accountId],
						verifiedAccountIds.includes(activeAccount.accountId),
					)}
					position={activePosition}
					total={needingCredentials.length}
					error={accountFailures[activeAccount.accountId]}
					busy={reconnectingAccountId === activeAccount.accountId}
					onBack={backToAccounts}
					onNext={startReconnect}
				/>
			);

		case "folders":
			return (
				<StepPendingFolders
					flow={flow}
					folders={foldersStillPending}
					onNext={() => onDone("imported")}
				/>
			);
	}
}

function DeadEnd({
	children,
	label,
	onBack,
}: {
	children: string;
	label: string;
	onBack: () => void;
}) {
	return (
		<div className="max-w-lg p-6">
			<FailureAlert title={children} />
			<Button variant="link" className="mt-3 px-0" onClick={onBack}>
				{label}
			</Button>
		</div>
	);
}

/**
 * The account the wizard was about to ask for is gone from GET /config — it was
 * deleted, or this configuration is not the one that was imported into. Saying
 * so beats a blank screen the reader cannot leave.
 */
function StepMissingAccount({ onBack }: { onBack: () => void }) {
	return (
		<DeadEnd label="Go to inbox" onBack={onBack}>
			That account is no longer in this instance's configuration, so there is
			nothing left to sign in to. Open Settings › Accounts to see what is here.
		</DeadEnd>
	);
}

/** The partial-import screen with no report behind it — only reachable from a bug. */
function StepMissingReport({ onBack }: { onBack: () => void }) {
	return (
		<DeadEnd label="Choose another file" onBack={onBack}>
			The import stopped but produced no report, so nothing here can say what it
			wrote. Open Settings to see what this instance holds before importing
			again.
		</DeadEnd>
	);
}
