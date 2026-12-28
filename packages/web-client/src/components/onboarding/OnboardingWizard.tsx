/**
 * OnboardingWizard — full account setup flow.
 *
 * Steps on Fabric's Wizard: Welcome → Connector → Address → Servers → Credentials → Test → Sync → Inbox
 *        Provider path: Connector → SignIn → redirect → calendar or inbox
 *        A server without a provider has nothing to choose, so no Connector
 *
 * Entry points:
 *  - First-run (zero accounts): full-screen wizard via /onboarding route
 *  - Settings "Add account": account setup steps embedded in the settings content area
 *
 * Backend deps status:
 *  - POST /accounts — CREATE. Exists.
 *  - POST /accounts/test-connection — Exists.
 *  - GET /accounts/{accountId}/sync/status — Exists (#431 syncPhase).
 *  - POST /accounts/oauth/{provider}/start — Exists.
 *  - GET /autodiscovery?email=… — NOT YET IMPLEMENTED (TypeSpec-first, future).
 *    Client-side autodiscovery (provider table + Mozilla autoconfig) used instead.
 */

import {
	accountOperationsCreateAccountMutation,
	configOperationsGetConfigOptions,
	configOperationsGetConfigQueryKey,
	syncOperationsGetSyncStatusOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	ALL_MAIL,
	Button,
	CheckRow,
	ConnectorTile,
	FailureAlert,
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
	FieldTitle,
	Input,
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	Kbd,
	type MailAge,
	MailAgeField,
	mailAgeError,
	ServerFields,
	securityToApi,
	stepsAround,
	syncMonthsOf,
	type WizardStep,
} from "@remit/ui";
import {
	AtSign,
	CalendarDays,
	FileBraces,
	Inbox,
	LoaderCircle,
	Mail,
} from "@remit/ui/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { useHoldUpdates } from "../../hooks/useHoldUpdates";
// useRef is kept for the hasCreatedRef guard — not for DOM refs
import {
	type DiscoveryResult,
	discoverSettings,
	getAppPasswordUrl,
	getDiscoveryStatusMessage,
	getEmailDomain,
} from "../../lib/autodiscovery.js";
import { getPresetById, presetIdForEmail } from "../../lib/provider-presets.js";
import { invalidateSidebar } from "../../lib/sidebar";
import {
	newAccountTask,
	type SignInProvider,
	type SignInTask,
} from "../../lib/sign-in";
import { ProviderSelect } from "../ProviderSelect";
import { computeSmtpAutoFill } from "../settings/account-form-helpers.js";
import { ProviderSignInStep } from "../sign-in/ProviderSignInStep";
import {
	ConnectionTestStep,
	CredentialsStep,
	type ServerConfig,
} from "./credential-steps.js";
import { type Flow, FlowStep, useStepKeys } from "./FlowStep.js";

/* ------------------------------------------------------------------ */
/* Wizard step definitions                                            */
/* ------------------------------------------------------------------ */

type StepId =
	| "welcome"
	| "connector"
	| "sign-in"
	| "address"
	| "servers"
	| "credentials"
	| "test"
	| "sync";

const STEPS: Record<StepId, WizardStep> = {
	welcome: { title: "Welcome", description: "What Remit does." },
	connector: {
		title: "Account",
		description: "Choose where your mail or calendar is.",
	},
	"sign-in": { title: "Sign-in", description: "" },
	address: { title: "Address", description: "The account's email address." },
	servers: { title: "Servers", description: "Where the mail lives." },
	credentials: { title: "Credentials", description: "Sign in to the servers." },
	test: { title: "Test", description: "Check that the servers answer." },
	sync: { title: "Sync", description: "Bring in the newest mail." },
};

/** "imap", or the key of a provider. */
type ConnectorChoice = string;
const IMAP: ConnectorChoice = "imap";

const IMAP_PATH: readonly StepId[] = [
	"address",
	"servers",
	"credentials",
	"test",
	"sync",
];

/* ------------------------------------------------------------------ */
/* State shapes                                                        */
/* ------------------------------------------------------------------ */

interface WizardState {
	email: string;
	displayName: string;
	mailAge: MailAge;
	imapConfig: ServerConfig;
	smtpConfig: ServerConfig;
	username: string;
	password: string;
	discoveryResult: DiscoveryResult | null;
	/** True if autodiscovery succeeded (affects subtitle copy) */
	discovered: boolean;
	/** Account ID created at step 7 */
	createdAccountId: string | null;
}

const DEFAULT_IMAP: ServerConfig = { host: "", port: 993, security: "tls" };
const DEFAULT_SMTP: ServerConfig = {
	host: "",
	port: 587,
	security: "starttls",
};

/* ------------------------------------------------------------------ */
/* Individual step components                                         */
/* ------------------------------------------------------------------ */

/**
 * First run. Importing a config file sits beside adding the first account, not
 * under it: someone arriving from another Reader has already made every choice
 * the wizard is about to ask for, and the file is the shorter road.
 */
export function StepWelcome({
	flow,
	onStart,
	onImportConfig,
}: {
	flow: Flow;
	onStart: () => void;
	onImportConfig?: () => void;
}) {
	useStepKeys({ onEnter: onStart });

	return (
		<FlowStep
			flow={flow}
			title="Welcome to Remit"
			subtitle={
				onImportConfig
					? "Set up your first account, or bring the settings from another Reader."
					: "One inbox for all your mail, with context about every message."
			}
			actions={
				<>
					<Button onClick={onStart}>Add your first account</Button>
					{onImportConfig ? (
						<Button variant="secondary" onClick={onImportConfig}>
							<FileBraces />
							Import a config file
						</Button>
					) : (
						<span className="text-xs text-faint">
							<Kbd>Enter</Kbd> to continue
						</span>
					)}
				</>
			}
		>
			<div className="flex flex-col items-start">
				<span className="flex size-14 items-center justify-center rounded-md tint [--c:var(--fabric-primary)]">
					<Mail className="size-7 text-primary" />
				</span>
				<p className="mt-5 max-w-sm text-dense leading-relaxed text-muted-foreground">
					Remit syncs your existing mailboxes and tells you who is really
					writing to you — sender history, authenticity checks, and similar
					messages, right next to every email.
				</p>
				{onImportConfig && (
					<p className="mt-3 max-w-sm text-dense leading-relaxed text-muted-foreground">
						A config file carries your accounts, folder roles, rules, flagged
						senders and appearance from another Reader. It never carries
						passwords, so you sign in again here.
					</p>
				)}
			</div>
		</FlowStep>
	);
}

interface ConnectorOption {
	key: ConnectorChoice;
	name: string;
	description: string;
	icon: ReactNode;
}

/** A mail account that a provider signs in for isn't "another" one. */
const otherMailExamples = (providers: SignInProvider[]): string =>
	["gmail", "icloud", "fastmail"]
		.flatMap((id) => getPresetById(id) ?? [])
		.filter(
			(preset) =>
				!providers.some(
					({ imapHosts, services }) =>
						imapHosts.includes(preset.imap.host) && services.includes("Mail"),
				),
		)
		.map(({ label }) => label)
		.join(", ");

const accountsToAdd = (providers: SignInProvider[]): ConnectorOption[] => [
	...providers.map(({ key, name, services, look }) =>
		services.includes("Mail")
			? {
					key,
					name,
					description: `${look.description} You sign in with ${name}.`,
					icon: <Inbox className="size-5" />,
				}
			: {
					key,
					name: `${name} Calendar`,
					description: `You sign in with ${name}.`,
					icon: <CalendarDays className="size-5" />,
				},
	),
	{
		key: IMAP,
		name: "Another mail provider",
		description: `Such as ${otherMailExamples(providers)} or your own.`,
		icon: <Mail className="size-5" />,
	},
];

function StepConnector({
	flow,
	providers,
	selected,
	onSelect,
	onContinue,
	onBack,
}: {
	flow: Flow;
	/** The server's list. */
	providers: SignInProvider[];
	selected: ConnectorChoice;
	onSelect: (choice: ConnectorChoice) => void;
	onContinue: () => void;
	onBack?: () => void;
}) {
	useStepKeys({ onEnter: onContinue, onEscape: onBack ?? flow.onExit });

	return (
		<FlowStep
			flow={flow}
			title="Which account do you want to add?"
			subtitle="Choose where your mail or calendar is."
			actions={
				<>
					{onBack && (
						<Button variant="secondary" onClick={onBack}>
							Back
						</Button>
					)}
					<Button onClick={onContinue}>Continue</Button>
				</>
			}
		>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{accountsToAdd(providers).map(({ key, ...option }) => (
					<ConnectorTile
						key={key}
						{...option}
						selected={selected === key}
						onSelect={() => onSelect(key)}
					/>
				))}
			</div>
		</FlowStep>
	);
}

/** False once the step was left, for what comes back after that. */
const useStepIsMounted = () => {
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	return mounted;
};

function StepAddress({
	flow,
	initialEmail,
	initialDisplayName,
	initialMailAge,
	onContinue,
	onBack,
}: {
	flow: Flow;
	initialEmail: string;
	initialDisplayName: string;
	initialMailAge: MailAge;
	onContinue: (
		email: string,
		displayName: string,
		mailAge: MailAge,
		result: DiscoveryResult | null,
	) => void;
	onBack?: () => void;
}) {
	const [email, setEmail] = useState(initialEmail);
	const [displayName, setDisplayName] = useState(initialDisplayName);
	const [mailAge, setMailAge] = useState(initialMailAge);
	const [mailAgeWrong, setMailAgeWrong] = useState<string>();
	const [discovering, setDiscovering] = useState(false);
	const [statusMsg, setStatusMsg] = useState("");
	const [error, setError] = useState<string | null>(null);
	// Leaving the step abandons the lookup, which would otherwise bring the
	// wizard and the discarded address back.
	const stepIsMounted = useStepIsMounted();

	const handleSubmit = useCallback(async () => {
		const trimmed = email.trim();
		if (!getEmailDomain(trimmed)) {
			setError("Enter a valid email address.");
			return;
		}
		setError(null);
		const ageWrong = mailAgeError(mailAge);
		setMailAgeWrong(ageWrong);
		if (ageWrong) return;

		setDiscovering(true);
		setStatusMsg(getDiscoveryStatusMessage(trimmed));
		try {
			// Short budget — browser autoconfig fetches are CORS-blocked and
			// fall through to the heuristic; see discoverSettings docs.
			const result = await discoverSettings(trimmed);
			if (!stepIsMounted.current) return;
			onContinue(trimmed, displayName.trim(), mailAge, result);
		} finally {
			setDiscovering(false);
		}
	}, [email, displayName, mailAge, onContinue, stepIsMounted]);

	useStepKeys({
		onEnter: () => !discovering && void handleSubmit(),
		onEscape: onBack ?? flow.onExit,
	});

	return (
		<FlowStep
			flow={flow}
			title="What's the email address?"
			subtitle="We'll detect the server settings for you."
			actions={
				<>
					{onBack && (
						<Button variant="secondary" onClick={onBack}>
							Back
						</Button>
					)}
					<Button disabled={discovering} onClick={() => void handleSubmit()}>
						Continue
					</Button>
				</>
			}
		>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="onboarding-email">Email address</FieldLabel>
					<InputGroup>
						<InputGroupAddon>
							<AtSign />
						</InputGroupAddon>
						<InputGroupInput
							id="onboarding-email"
							placeholder="you@example.com"
							value={email}
							onChange={(e) => {
								setEmail(e.target.value);
								setError(null);
							}}
							type="email"
							autoComplete="email"
						/>
					</InputGroup>
				</Field>
				<Field>
					<FieldLabel htmlFor="onboarding-display-name">
						Display name (optional)
					</FieldLabel>
					<Input
						id="onboarding-display-name"
						placeholder="Alice"
						value={displayName}
						onChange={(e) => setDisplayName(e.target.value)}
					/>
					<FieldDescription>
						What to call this account in Remit. Leave blank to use a name
						derived from the address.
					</FieldDescription>
				</Field>
				<div>
					<FieldTitle>Mail</FieldTitle>
					<MailAgeField
						isNew
						value={mailAge}
						error={mailAgeWrong}
						onChange={(next) => {
							setMailAgeWrong(undefined);
							setMailAge(next);
						}}
					/>
				</div>
				{discovering && (
					<div className="flex items-center gap-2 text-sm text-muted-foreground">
						<LoaderCircle className="size-3.5 animate-spin text-primary" />
						{statusMsg}
					</div>
				)}
				{error && !discovering && <FailureAlert title={error} />}
			</FieldGroup>
		</FlowStep>
	);
}

export function StepServers({
	flow,
	email,
	imapConfig,
	smtpConfig,
	discovered,
	onContinue,
	onBack,
	onChange,
}: {
	flow: Flow;
	email: string;
	imapConfig: ServerConfig;
	smtpConfig: ServerConfig;
	discovered: boolean;
	onContinue: () => void;
	onBack: () => void;
	onChange: (imap: ServerConfig, smtp: ServerConfig) => void;
}) {
	const [imap, setImap] = useState<ServerConfig>(imapConfig);
	const [smtp, setSmtp] = useState<ServerConfig>(smtpConfig);
	const [providerId, setProviderId] = useState<string>(() =>
		presetIdForEmail(email),
	);
	const [advanced, setAdvanced] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const preset = getPresetById(providerId);
	// A recognised provider locks the fields until the user chooses Advanced.
	const locked = preset !== undefined && !advanced;

	const applyPreset = useCallback((id: string) => {
		setProviderId(id);
		setAdvanced(false);
		setError(null);
		const next = getPresetById(id);
		if (!next) return;
		setImap({
			host: next.imap.host,
			port: next.imap.port,
			security: next.imap.security,
		});
		setSmtp({
			host: next.smtp.host,
			port: next.smtp.port,
			security: next.smtp.security,
		});
	}, []);

	// Propagate changes upward immediately
	useEffect(() => {
		onChange(imap, smtp);
	}, [imap, smtp, onChange]);

	const isValid = imap.host.trim() !== "";

	const handleContinue = useCallback(() => {
		if (!isValid) {
			setError("Enter the IMAP host.");
			return;
		}
		setError(null);
		onContinue();
	}, [isValid, onContinue]);

	useStepKeys({ onEnter: handleContinue, onEscape: onBack });

	const domain = email.split("@")[1] ?? "your domain";
	const subtitle = preset
		? "Pick your provider to fill in the right settings — or choose Custom to enter them by hand."
		: discovered
			? "Found via autodiscovery — adjust anything that looks off."
			: `We couldn't detect settings for ${domain} — enter them manually.`;

	const badge = locked
		? ({ label: "preset", variant: "secondary" } as const)
		: !preset && discovered
			? ({ label: "detected", variant: "success-light" } as const)
			: undefined;

	const appPasswordUrl = preset?.passwordHelp.url ?? getAppPasswordUrl(email);

	return (
		<FlowStep
			flow={flow}
			title="Confirm server settings"
			subtitle={subtitle}
			actions={
				<>
					<Button variant="secondary" onClick={onBack}>
						Back
					</Button>
					<Button onClick={handleContinue}>Continue</Button>
				</>
			}
		>
			<div className="space-y-5">
				{error && <FailureAlert title={error} />}
				<Field>
					<FieldLabel htmlFor="provider-select">Provider</FieldLabel>
					<ProviderSelect
						id="provider-select"
						value={providerId}
						onChange={applyPreset}
					/>
					{preset && (
						<FieldDescription>
							{locked ? (
								<>
									Server settings are pre-filled for {preset.label} and locked.{" "}
									<Button
										variant="link"
										className="h-auto p-0 underline"
										onClick={() => setAdvanced(true)}
									>
										Advanced
									</Button>{" "}
									lets you edit them by hand.
								</>
							) : (
								<>Editing {preset.label}'s settings by hand.</>
							)}
						</FieldDescription>
					)}
				</Field>
				<ServerFields
					legend="IMAP — incoming"
					badge={badge}
					readOnly={locked}
					host={imap.host}
					port={String(imap.port)}
					security={imap.security}
					hostPlaceholder="imap.example.com"
					portPlaceholder="993"
					onHostChange={(v) => {
						setImap((s) => ({ ...s, host: v }));
						setError(null);
					}}
					onPortChange={(v) => setImap((s) => ({ ...s, port: Number(v) }))}
					onSecurityChange={(v) => setImap((s) => ({ ...s, security: v }))}
				/>
				<p className="text-xs text-faint">
					Sending (SMTP) is optional — leave it blank to set up a receive-only
					account and add sending later in Settings.
				</p>
				<ServerFields
					legend="SMTP — outgoing (optional)"
					badge={badge}
					readOnly={locked}
					host={smtp.host}
					port={String(smtp.port)}
					security={smtp.security}
					hostPlaceholder="smtp.example.com"
					portPlaceholder="587"
					onHostChange={(v) => {
						setSmtp((s) => ({ ...s, host: v }));
						setError(null);
					}}
					onPortChange={(v) => setSmtp((s) => ({ ...s, port: Number(v) }))}
					onSecurityChange={(v) => setSmtp((s) => ({ ...s, security: v }))}
				/>
				{preset && (
					<p className="text-xs text-faint">
						{preset.passwordHelp.text}{" "}
						{appPasswordUrl && (
							<a
								href={appPasswordUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="text-primary underline"
							>
								Get an app password
							</a>
						)}
					</p>
				)}
			</div>
		</FlowStep>
	);
}

function StepSync({
	flow,
	email,
	displayName,
	mailAge,
	imapConfig,
	smtpConfig,
	username,
	password,
	onGoToInbox,
}: {
	flow: Flow;
	email: string;
	displayName: string;
	mailAge: MailAge;
	imapConfig: ServerConfig;
	smtpConfig: ServerConfig;
	username: string;
	password: string;
	onGoToInbox: (accountId: string) => void;
}) {
	const queryClient = useQueryClient();
	const [accountId, setAccountId] = useState<string | null>(null);
	const [createError, setCreateError] = useState<string | null>(null);
	const hasCreatedRef = useRef(false);

	const syncMonths = syncMonthsOf(mailAge) || undefined;
	const imapTls = securityToApi(imapConfig.security);
	const smtpTls = securityToApi(smtpConfig.security);

	const createMutation = useMutation({
		...accountOperationsCreateAccountMutation(),
		onSuccess: (data) => {
			setAccountId(data.accountId);
			queryClient.invalidateQueries({
				queryKey: configOperationsGetConfigQueryKey(),
			});
			void invalidateSidebar(queryClient);
		},
		onError: (err) => {
			setCreateError(
				err instanceof Error ? err.message : "Failed to create account",
			);
		},
	});

	// Create the account once on mount
	// biome-ignore lint/correctness/useExhaustiveDependencies: mount-only effect guarded by hasCreatedRef; re-running on field change would trigger duplicate account creation
	useEffect(() => {
		if (hasCreatedRef.current) return;
		hasCreatedRef.current = true;

		// SMTP is optional. When the user left the host blank the account is
		// receive-only: send no SMTP host so the backend derives smtpEnabled=false.
		// Only when a host was supplied do we autofill the remaining SMTP fields.
		const smtpConfigured = smtpConfig.host.trim() !== "";
		const autoFill = computeSmtpAutoFill({
			imapHost: imapConfig.host,
			smtpHost: smtpConfig.host,
			smtpPort: smtpConfig.port,
			smtpTls: smtpTls.tls,
			smtpStartTls: smtpTls.startTls,
		});
		const effectiveSmtp = smtpConfigured
			? (autoFill ?? {
					smtpHost: smtpConfig.host,
					smtpPort: smtpConfig.port,
					smtpTls: smtpTls.tls,
					smtpStartTls: smtpTls.startTls,
				})
			: null;

		createMutation.mutate({
			body: {
				email,
				displayName: displayName || undefined,
				username: username !== email ? username : undefined,
				password,
				syncMonths,
				imapHost: imapConfig.host,
				imapPort: imapConfig.port,
				imapTls: imapTls.tls,
				imapStartTls: imapTls.startTls,
				smtpHost: effectiveSmtp?.smtpHost || undefined,
				smtpPort: effectiveSmtp?.smtpPort || undefined,
				smtpTls: effectiveSmtp?.smtpTls ?? false,
				smtpStartTls: effectiveSmtp?.smtpStartTls ?? false,
			},
		});
	}, []);

	// Poll sync status every 2s once account is created. Stop polling once the
	// account reaches a terminal phase (complete/error) so we don't hammer the
	// endpoint while the user lingers on this step (pattern from ComposeProvider).
	const { data: syncStatus } = useQuery({
		...syncOperationsGetSyncStatusOptions({
			path: { accountId: accountId ?? "" },
		}),
		enabled: !!accountId,
		refetchInterval: (query) => {
			const phase = query.state.data?.syncPhase;
			return phase === "complete" || phase === "error" ? false : 2000;
		},
	});

	// When the account reaches a terminal error phase, surface its lastError
	// from the config (the sync-status response carries syncPhase but not
	// lastError). Only fetched once the account is created and in error.
	const syncErrored = syncStatus?.syncPhase === "error";
	const { data: config } = useQuery({
		...configOperationsGetConfigOptions(),
		enabled: !!accountId && syncErrored,
	});
	const syncLastError = config?.accounts.find(
		(a) => a.accountId === accountId,
	)?.lastError;

	// Determine inbox progress from mailboxes array
	const inboxMailbox = syncStatus?.mailboxes.find(
		(m) => m.fullPath === "INBOX" || m.fullPath === "Inbox",
	);
	const totalMailboxes = syncStatus?.mailboxCountTotal ?? 0;
	const syncedMailboxes = syncStatus?.mailboxCountSynced ?? 0;
	const inboxTotal = inboxMailbox?.messagesTotal ?? 0;
	const inboxSynced = inboxMailbox?.messagesSynced ?? 0;
	const inboxProgress = inboxTotal > 0 ? inboxSynced / inboxTotal : 0;

	// Determine check states based on syncPhase
	const syncPhase = syncStatus?.syncPhase;
	const mailboxState = syncErrored
		? "failed"
		: syncPhase === "idle" || syncPhase === undefined
			? "running"
			: syncPhase === "discovering_mailboxes"
				? "running"
				: totalMailboxes > 0
					? "ok"
					: "running";

	const inboxSyncState = syncErrored
		? "failed"
		: !syncPhase ||
				syncPhase === "idle" ||
				syncPhase === "discovering_mailboxes"
			? "pending"
			: syncPhase === "syncing_inbox" || syncPhase === "syncing_others"
				? "running"
				: "ok";

	const otherSyncState = syncErrored
		? "failed"
		: !syncPhase ||
				syncPhase === "idle" ||
				syncPhase === "discovering_mailboxes" ||
				syncPhase === "syncing_inbox"
			? "pending"
			: syncPhase === "syncing_others"
				? "running"
				: "ok";

	const canGoToInbox = !!accountId;

	if (createError) {
		return (
			<FlowStep
				flow={flow}
				title="Couldn't create account"
				subtitle="Something went wrong saving your account."
				actions={
					<Button
						onClick={() => {
							hasCreatedRef.current = false;
							setCreateError(null);
							createMutation.mutate({
								body: {
									email,
									displayName: displayName || undefined,
									username: username !== email ? username : undefined,
									password,
									syncMonths,
									imapHost: imapConfig.host,
									imapPort: imapConfig.port,
									imapTls: imapTls.tls,
									imapStartTls: imapTls.startTls,
									smtpHost: smtpConfig.host || undefined,
									smtpPort: smtpConfig.port || undefined,
									smtpTls: smtpTls.tls,
									smtpStartTls: smtpTls.startTls,
								},
							});
						}}
					>
						Retry
					</Button>
				}
			>
				<code className="block rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground">
					{createError}
				</code>
			</FlowStep>
		);
	}

	return (
		<FlowStep
			flow={{
				...flow,
				// The server may be creating the account, so there is no way out
				// until it answers.
				onExit: accountId ? () => onGoToInbox(accountId) : undefined,
			}}
			title={`Syncing ${email}`}
			subtitle="Newest mail first — you can start reading right away."
			actions={
				<>
					{canGoToInbox ? (
						<Button onClick={() => accountId && onGoToInbox(accountId)}>
							Go to inbox
						</Button>
					) : (
						<Button disabled>
							<LoaderCircle className="animate-spin" />
							Creating account…
						</Button>
					)}
					<span className="text-xs text-faint">
						Sync continues in the background
					</span>
				</>
			}
		>
			{createMutation.isPending ? (
				<div className="flex items-center gap-2 py-4 text-dense text-muted-foreground">
					<LoaderCircle className="size-4 animate-spin text-primary" />
					Creating your account…
				</div>
			) : (
				<div className="space-y-3">
					{inboxTotal > 0 && (
						<div>
							<div className="flex items-baseline justify-between text-xs">
								<span className="font-medium text-foreground">INBOX</span>
								<span className="text-faint tabular-nums">
									{inboxSynced.toLocaleString()}
									{!mailAge.limited && ` / ${inboxTotal.toLocaleString()}`}{" "}
									messages
								</span>
							</div>
							{/* The server's total counts older mail too. */}
							{!mailAge.limited && (
								<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
									<div
										className="h-full rounded-full bg-primary transition-all duration-500"
										style={{ width: `${Math.max(2, inboxProgress * 100)}%` }}
									/>
								</div>
							)}
						</div>
					)}
					<div className="divide-y divide-border">
						<CheckRow
							label="Mailboxes discovered"
							detail={
								totalMailboxes > 0
									? `${totalMailboxes} mailbox${totalMailboxes === 1 ? "" : "es"} found`
									: "Discovering…"
							}
							state={mailboxState}
						/>
						<CheckRow
							label="INBOX"
							detail={
								inboxSyncState === "ok"
									? `${inboxSynced.toLocaleString()} messages synced`
									: inboxSyncState === "running"
										? "Syncing newest first…"
										: "Queued"
							}
							state={inboxSyncState}
						/>
						{syncedMailboxes > 1 ||
						syncPhase === "syncing_others" ||
						syncPhase === "complete" ? (
							<CheckRow
								label="Other mailboxes"
								detail={
									otherSyncState === "ok"
										? `${syncedMailboxes - 1} mailboxes synced`
										: otherSyncState === "running"
											? "Syncing…"
											: "Queued"
								}
								state={otherSyncState}
							/>
						) : null}
					</div>
					{syncErrored && (
						<div className="mt-2 space-y-2">
							<p className="text-xs text-destructive">
								Sync stalled. The account is still active —{" "}
								<Button
									variant="link"
									className="h-auto p-0 text-xs text-current underline"
									onClick={() => {
										queryClient.invalidateQueries({
											queryKey: syncOperationsGetSyncStatusOptions({
												path: { accountId: accountId ?? "" },
											}).queryKey,
										});
									}}
								>
									retry
								</Button>
							</p>
							{syncLastError && (
								<code className="block rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground">
									{syncLastError}
								</code>
							)}
						</div>
					)}
				</div>
			)}
		</FlowStep>
	);
}

/* ------------------------------------------------------------------ */
/* Main wizard orchestrator                                           */
/* ------------------------------------------------------------------ */

export interface OnboardingWizardProps {
	/** If false, show the Welcome step first */
	skipWelcome?: boolean;
	/** Called when the reader opens the inbox. */
	onComplete: (accountId: string) => void;
	/** Leaves without adding an account. Absent on first run, where Exit goes back to the welcome step. */
	onCancel?: () => void;
	/**
	 * Offered on the welcome step only, beside adding the first account. Absent
	 * where the wizard is embedded to add an account to an instance that already
	 * has one — importing a configuration is a first-run move, not an add.
	 */
	onImportConfig?: () => void;
	/** Opens on a provider's sign-in that has to be done again. */
	signInTask?: SignInTask;
	/** A provider's sign-in ended well in another window. */
	onSignedIn: (accountId: string) => void;
}

const EMPTY_STATE: WizardState = {
	email: "",
	displayName: "",
	mailAge: ALL_MAIL,
	imapConfig: DEFAULT_IMAP,
	smtpConfig: DEFAULT_SMTP,
	username: "",
	password: "",
	discoveryResult: null,
	discovered: false,
	createdAccountId: null,
};

export function OnboardingWizard({
	skipWelcome = false,
	onComplete,
	onCancel,
	onImportConfig,
	signInTask,
	onSignedIn,
}: OnboardingWizardProps) {
	useHoldUpdates();
	const { data: config } = useQuery(configOperationsGetConfigOptions());
	const providers = config?.signInProviders ?? [];
	const [openStep, setStep] = useState<StepId>(
		signInTask ? "sign-in" : skipWelcome ? "connector" : "welcome",
	);
	const hasChoice = providers.length > 0;
	const step = openStep === "connector" && !hasChoice ? "address" : openStep;
	const [picked, setPicked] = useState<ConnectorChoice | undefined>(
		signInTask?.provider.key,
	);
	const connector = picked ?? providers[0]?.key ?? IMAP;
	const [task, setTask] = useState(signInTask);
	// The list is read again during a sign-in, and can lose the provider then.
	const provider =
		step === "sign-in"
			? task?.provider
			: providers.find(({ key }) => key === connector);
	const [state, setState] = useState<WizardState>(EMPTY_STATE);

	// Welcome → Connector
	const handleWelcomeStart = useCallback(() => setStep("connector"), []);

	// Address → Servers
	const handleAddressContinue = useCallback(
		(
			email: string,
			displayName: string,
			mailAge: MailAge,
			result: DiscoveryResult | null,
		) => {
			let imap = DEFAULT_IMAP;
			let smtp = DEFAULT_SMTP;
			let discovered = false;

			if (result) {
				// Heuristic is a fallback, not "discovered"
				discovered = result.source !== "heuristic";
				imap = {
					host: result.imap.host,
					port: result.imap.port,
					security: result.imap.security,
				};
				smtp = {
					host: result.smtp.host,
					port: result.smtp.port,
					security: result.smtp.security,
				};
			}

			setState((s) => ({
				...s,
				email,
				displayName,
				mailAge,
				imapConfig: imap,
				smtpConfig: smtp,
				discoveryResult: result,
				discovered,
				username: email,
			}));
			setStep(discovered ? "credentials" : "servers");
		},
		[],
	);

	// Servers → Credentials
	const handleServersChange = useCallback(
		(imap: ServerConfig, smtp: ServerConfig) => {
			setState((s) => ({ ...s, imapConfig: imap, smtpConfig: smtp }));
		},
		[],
	);

	// Credentials → Test
	const handleCredentialsChange = useCallback(
		(username: string, password: string) => {
			setState((s) => ({ ...s, username, password }));
		},
		[],
	);

	// Test → Sync
	const handleTestSuccess = useCallback(() => setStep("sync"), []);

	// Sync continues in the inbox.
	const handleGoToInbox = onComplete;

	const path: readonly StepId[] = [
		...(skipWelcome ? [] : (["welcome"] as const)),
		...(hasChoice ? (["connector"] as const) : []),
		...(provider ? (["sign-in"] as const) : IMAP_PATH),
	];
	const activeStep = path.indexOf(step);

	const goTo = (next: StepId) => {
		setTask((now) => now && { ...now, wrong: undefined });
		setStep(next);
	};
	const goBack = activeStep > 0 ? () => goTo(path[activeStep - 1]) : undefined;

	const leave = () => {
		if (skipWelcome) {
			onCancel?.();
			return;
		}
		setState(EMPTY_STATE);
		setPicked(undefined);
		goTo("welcome");
	};

	const stepOf = (id: StepId): WizardStep => {
		if (id === "sign-in" && provider)
			return { title: provider.name, description: "" };
		return STEPS[id];
	};

	const flow: Flow = {
		title: skipWelcome ? "Add an account" : "Set up Remit",
		steps: stepsAround(path.map(stepOf), activeStep, step === "sync"),
		activeStep,
		onStepChange: (index) => goTo(path[index]),
		onExit: step === "welcome" ? undefined : leave,
	};

	switch (step) {
		case "welcome":
			return (
				<StepWelcome
					flow={flow}
					onStart={handleWelcomeStart}
					onImportConfig={onImportConfig}
				/>
			);

		case "connector":
			return (
				<StepConnector
					flow={flow}
					providers={providers}
					selected={connector}
					onSelect={setPicked}
					onContinue={() => {
						setPicked(connector);
						setTask(provider && newAccountTask(provider));
						setStep(path[activeStep + 1]);
					}}
					onBack={goBack}
				/>
			);

		case "sign-in":
			return task ? (
				<ProviderSignInStep
					flow={flow}
					task={task}
					onBack={goBack}
					onConnected={onSignedIn}
				/>
			) : null;

		case "address":
			return (
				<StepAddress
					flow={flow}
					initialEmail={state.email}
					initialDisplayName={state.displayName}
					initialMailAge={state.mailAge}
					onContinue={handleAddressContinue}
					onBack={goBack}
				/>
			);

		case "servers":
			return (
				<StepServers
					flow={flow}
					email={state.email}
					imapConfig={state.imapConfig}
					smtpConfig={state.smtpConfig}
					discovered={state.discovered}
					onContinue={() => setStep("credentials")}
					onBack={() => setStep("address")}
					onChange={handleServersChange}
				/>
			);

		case "credentials":
			return (
				<CredentialsStep
					flow={flow}
					title={`Sign in to ${state.email.split("@")[1] || "your mail server"}`}
					subtitle="Many providers require an app password instead of your normal one."
					email={state.email}
					username={state.username}
					password={state.password}
					onContinue={() => setStep("test")}
					onBack={() => setStep("servers")}
					onChange={handleCredentialsChange}
				/>
			);

		case "test":
			return (
				<ConnectionTestStep
					flow={flow}
					email={state.email}
					imapConfig={state.imapConfig}
					smtpConfig={state.smtpConfig}
					username={state.username}
					password={state.password}
					onSuccess={handleTestSuccess}
					onBackToCredentials={() => setStep("credentials")}
					onBackToServers={() => setStep("servers")}
				/>
			);

		case "sync":
			return (
				<StepSync
					flow={flow}
					email={state.email}
					displayName={state.displayName}
					mailAge={state.mailAge}
					imapConfig={state.imapConfig}
					smtpConfig={state.smtpConfig}
					username={state.username}
					password={state.password}
					onGoToInbox={handleGoToInbox}
				/>
			);
	}
}
