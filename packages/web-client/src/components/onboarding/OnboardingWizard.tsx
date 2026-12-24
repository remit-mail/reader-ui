/**
 * OnboardingWizard — full account setup flow.
 *
 * Steps on Fabric's Wizard: Welcome → Connector → Address → Servers → Credentials → Test → Sync → Inbox
 *        Provider path: Connector → SignIn → redirect → calendar or inbox
 *        Microsoft's own path, while the server's provider list doesn't hold it:
 *        Connector → MicrosoftEmail → redirect → MicrosoftGranted → Inbox
 *
 * Entry points:
 *  - First-run (zero accounts): full-screen wizard via /onboarding route
 *  - Settings "Add account": account setup steps embedded in the settings content area
 *
 * Backend deps status:
 *  - POST /accounts — CREATE. Exists.
 *  - POST /accounts/test-connection — Exists.
 *  - GET /accounts/{accountId}/sync/status — Exists (#431 syncPhase).
 *  - POST /accounts/oauth/{provider}/start — Exists for Microsoft (#473).
 *  - GET /autodiscovery?email=… — NOT YET IMPLEMENTED (TypeSpec-first, future).
 *    Client-side autodiscovery (provider table + Mozilla autoconfig) used instead.
 */

import {
	accountOperationsCreateAccountMutation,
	configOperationsGetConfigOptions,
	configOperationsGetConfigQueryKey,
	syncOperationsGetSyncStatusOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	ACCOUNT_SERVICE_EMPTY_MESSAGE,
	ACCOUNT_SERVICE_ROWS,
	type AccountService,
	AccountServiceChoice,
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	CheckRow,
	ConnectorTile,
	FailureAlert,
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
	Input,
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	Kbd,
	ServerFields,
	securityToApi,
	stepsAround,
	type WizardStep,
} from "@remit/ui";
import {
	AtSign,
	CalendarDays,
	FileBraces,
	Inbox,
	Info,
	LoaderCircle,
	Mail,
	Server,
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
	MICROSOFT,
	type SignInProvider,
	type SignInTask,
	signInProvidersOf,
	withMicrosoft,
} from "../../lib/sign-in";
import { ProviderSelect } from "../ProviderSelect";
import { computeSmtpAutoFill } from "../settings/account-form-helpers.js";
import { ProviderSignInStep } from "../sign-in/ProviderSignInStep";
import { accountKindOf, lookOf } from "../sign-in/provider-looks";
import { useProviderSignIn } from "../sign-in/useProviderSignIn";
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
	| "microsoft-email"
	| "microsoft-granted"
	| "address"
	| "servers"
	| "credentials"
	| "test"
	| "sync";

const STEPS: Record<StepId, WizardStep> = {
	welcome: { title: "Welcome", description: "What Remit does." },
	connector: { title: "Connector", description: "Choose a sign-in method." },
	"sign-in": { title: "Sign-in", description: "" },
	"microsoft-email": {
		title: "Microsoft sign-in",
		description: "Choose what Microsoft shares.",
	},
	"microsoft-granted": {
		title: "Access",
		description: "See what Microsoft granted.",
	},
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
	"connector",
	"address",
	"servers",
	"credentials",
	"test",
	"sync",
];
const PROVIDER_PATH: readonly StepId[] = ["connector", "sign-in"];
const MICROSOFT_PATH: readonly StepId[] = [
	"connector",
	"microsoft-email",
	"microsoft-granted",
];

/* ------------------------------------------------------------------ */
/* State shapes                                                        */
/* ------------------------------------------------------------------ */

interface WizardState {
	email: string;
	displayName: string;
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

/** Without a provider in the server's list the choice reads as it always did. */
const CONNECTORS: ConnectorOption[] = [
	{
		key: IMAP,
		name: "IMAP / SMTP",
		description: "Any mail provider — Fastmail, iCloud, your own server.",
		icon: <Server className="size-5" />,
	},
	{
		key: MICROSOFT.key,
		name: "Outlook / Microsoft 365",
		description:
			"Sign in with Microsoft. Works with Outlook.com and work accounts.",
		icon: <Inbox className="size-5" />,
	},
];

/** A mail account that a provider signs in for isn't "another" one. */
const otherMailExamples = (providers: SignInProvider[]): string =>
	["gmail", "icloud", "fastmail"]
		.flatMap((id) => getPresetById(id) ?? [])
		.filter(
			(preset) =>
				!providers.some(
					({ key, services }) =>
						key === preset.signInProvider && services.includes("Mail"),
				),
		)
		.map(({ label }) => label)
		.join(", ");

const accountsToAdd = (providers: SignInProvider[]): ConnectorOption[] => [
	...withMicrosoft(providers).map((provider) => ({
		key: provider.key,
		...accountKindOf(provider),
		icon: provider.services.includes("Mail") ? (
			<Inbox className="size-5" />
		) : (
			<CalendarDays className="size-5" />
		),
	})),
	{
		key: IMAP,
		name: "Another mail account",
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
	showBack,
}: {
	flow: Flow;
	/** The server's list. */
	providers: SignInProvider[];
	selected: ConnectorChoice;
	onSelect: (choice: ConnectorChoice) => void;
	onContinue: () => void;
	onBack: () => void;
	showBack: boolean;
}) {
	useStepKeys({ onEnter: onContinue, onEscape: onBack });
	const listed = providers.length > 0;
	const options = listed ? accountsToAdd(providers) : CONNECTORS;

	return (
		<FlowStep
			flow={flow}
			title={
				listed
					? "Which account do you want to add?"
					: "How does this account connect?"
			}
			subtitle={
				listed
					? "Choose where your mail or calendar is."
					: "Choose a sign-in method. IMAP works with any provider."
			}
			actions={
				<>
					{showBack && (
						<Button variant="secondary" onClick={onBack}>
							Back
						</Button>
					)}
					<Button onClick={onContinue}>
						{listed
							? "Continue"
							: selected === IMAP
								? "Continue with IMAP"
								: "Continue with Microsoft"}
					</Button>
				</>
			}
		>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{options.map(({ key, ...option }) => (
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

export interface StepMicrosoftEmailProps {
	flow: Flow;
	refusal?: MicrosoftRefusal;
	onBack: () => void;
	onConnected: (accountId: string) => void;
}

export function StepMicrosoftEmail({
	flow,
	refusal,
	onBack,
	onConnected,
}: StepMicrosoftEmailProps) {
	const [email, setEmail] = useState(refusal?.email ?? "");
	const [services, setServices] = useState<AccountService[]>(
		refusal?.services ?? MICROSOFT.services,
	);
	const [servicesRefused, setServicesRefused] = useState(false);
	const { error, redirecting, awaitingReturn, start } = useProviderSignIn({
		provider: MICROSOFT,
		initialError: refusal?.message,
		isDone: (_account, isNew) => isNew,
		onConnected,
	});

	const handleSubmit = () => {
		if (services.length === 0) {
			setServicesRefused(true);
			return;
		}
		start({ email: email.trim() || undefined, services });
	};

	useStepKeys({ onEnter: handleSubmit, onEscape: onBack });

	return (
		<FlowStep
			flow={flow}
			title={
				refusal?.reconnect && refusal.email
					? `Reconnect ${refusal.email}`
					: "Microsoft sign-in"
			}
			subtitle="Choose what you want to use in Remit."
			actions={
				<>
					<Button variant="secondary" onClick={onBack}>
						Back
					</Button>
					<Button onClick={handleSubmit} disabled={redirecting}>
						{redirecting && <LoaderCircle className="size-4 animate-spin" />}
						{redirecting
							? "Redirecting…"
							: awaitingReturn
								? "Start over"
								: "Sign in with Microsoft"}
					</Button>
				</>
			}
		>
			<FieldGroup>
				<AccountServiceChoice
					offered={MICROSOFT.services}
					selected={services}
					notes={lookOf(MICROSOFT.key).notes}
					onChange={(next) => {
						setServices(next);
						if (next.length > 0) setServicesRefused(false);
					}}
					error={servicesRefused ? ACCOUNT_SERVICE_EMPTY_MESSAGE : undefined}
				/>
				<Field>
					<FieldLabel htmlFor="microsoft-email">
						Email address (optional)
					</FieldLabel>
					<InputGroup>
						<InputGroupAddon>
							<AtSign />
						</InputGroupAddon>
						<InputGroupInput
							id="microsoft-email"
							placeholder="you@outlook.com"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							type="email"
							autoComplete="email"
						/>
					</InputGroup>
					<FieldDescription>
						Pre-fills the Microsoft sign-in form. Leave blank to choose on the
						Microsoft page.
					</FieldDescription>
				</Field>
				{awaitingReturn && (
					<Alert role="status">
						<Info aria-hidden="true" />
						<AlertTitle>Waiting for Microsoft</AlertTitle>
						<AlertDescription>
							Finish signing in — this window carries on the moment the account
							is connected, wherever you finished.
						</AlertDescription>
					</Alert>
				)}
				{error && <FailureAlert title={error} />}
			</FieldGroup>
		</FlowStep>
	);
}

export interface StepMicrosoftGrantedProps {
	flow: Flow;
	accountId: string;
	onSignInAgain: () => void;
	onContinue: (accountId: string, syncsMail: boolean) => void;
}

export function StepMicrosoftGranted({
	flow,
	accountId,
	onSignInAgain,
	onContinue,
}: StepMicrosoftGrantedProps) {
	const {
		data: config,
		isError,
		isFetching,
		refetch,
	} = useQuery(configOperationsGetConfigOptions());
	const account = config?.accounts.find(
		(candidate) => candidate.accountId === accountId,
	);

	if (isError) {
		return (
			<FlowStep
				flow={flow}
				title="Couldn't read the new account"
				subtitle="Microsoft finished, but this instance did not answer."
				actions={
					<Button onClick={() => void refetch()} disabled={isFetching}>
						Retry
					</Button>
				}
			>
				<FailureAlert
					title="Couldn't load the account Microsoft just connected."
					error="Check your connection and retry, or open Settings › Accounts to see it."
				/>
			</FlowStep>
		);
	}

	if (!config || (!account && isFetching)) {
		return (
			<FlowStep
				flow={flow}
				title="Reading the new account"
				subtitle="Checking what Microsoft granted."
				actions={<span className="text-xs text-faint">Loading…</span>}
			>
				<div className="flex items-center gap-2 py-4 text-dense text-muted-foreground">
					<LoaderCircle className="size-4 animate-spin text-primary" />
					Loading the account…
				</div>
			</FlowStep>
		);
	}

	if (!account) {
		return (
			<FlowStep
				flow={flow}
				title="The account is not here"
				subtitle="Microsoft sent the sign-in back, but no account was kept."
				actions={<Button onClick={onSignInAgain}>Sign in again</Button>}
			>
				<FailureAlert
					title="This instance holds no account from that sign-in."
					error="Sign in with Microsoft again to connect it."
				/>
			</FlowStep>
		);
	}

	return (
		<AccountGranted flow={flow} account={account} onContinue={onContinue} />
	);
}

export interface AccountGrantedProps {
	flow: Flow;
	account: Pick<
		RemitImapAccountResponse,
		"accountId" | "email" | "syncedServices" | "grantedScopes"
	>;
	onContinue: (accountId: string, syncsMail: boolean) => void;
}

export function AccountGranted({
	flow,
	account,
	onContinue,
}: AccountGrantedProps) {
	const finish = () =>
		onContinue(account.accountId, account.syncedServices.includes("Mail"));
	return (
		<FlowStep
			flow={{ ...flow, onExit: finish }}
			title={`Connected ${account.email}`}
			subtitle="Microsoft granted access to what you picked."
			actions={
				<>
					<Button onClick={finish}>Continue</Button>
					<span className="text-xs text-faint">
						Change this later in Settings › Accounts
					</span>
				</>
			}
		>
			<div className="space-y-3">
				<div className="divide-y divide-border">
					{ACCOUNT_SERVICE_ROWS.map((row) =>
						account.syncedServices.includes(row.id) ? (
							<CheckRow
								key={row.id}
								label={row.label}
								detail={
									lookOf(MICROSOFT.key).notes?.[row.id] ??
									"Access granted — syncing"
								}
								state="ok"
							/>
						) : (
							<CheckRow
								key={row.id}
								label={row.label}
								detail="Not synced. Turn it on in Settings › Accounts; Microsoft asks for access then."
								state="pending"
							/>
						),
					)}
				</div>
				<div>
					<p className="text-xs text-faint">Permissions Microsoft granted</p>
					<code
						className="mt-1 block rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground"
						data-testid="granted-scopes"
					>
						{account.grantedScopes.join(" ")}
					</code>
				</div>
			</div>
		</FlowStep>
	);
}

function StepAddress({
	flow,
	initialEmail,
	initialDisplayName,
	onContinue,
	onBack,
}: {
	flow: Flow;
	initialEmail: string;
	initialDisplayName: string;
	onContinue: (
		email: string,
		displayName: string,
		result: DiscoveryResult | null,
	) => void;
	onBack: () => void;
}) {
	const [email, setEmail] = useState(initialEmail);
	const [displayName, setDisplayName] = useState(initialDisplayName);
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

		setDiscovering(true);
		setStatusMsg(getDiscoveryStatusMessage(trimmed));
		try {
			// Short budget — browser autoconfig fetches are CORS-blocked and
			// fall through to the heuristic; see discoverSettings docs.
			const result = await discoverSettings(trimmed);
			if (!stepIsMounted.current) return;
			onContinue(trimmed, displayName.trim(), result);
		} finally {
			setDiscovering(false);
		}
	}, [email, displayName, onContinue, stepIsMounted]);

	useStepKeys({
		onEnter: () => !discovering && void handleSubmit(),
		onEscape: onBack,
	});

	return (
		<FlowStep
			flow={flow}
			title="What's the email address?"
			subtitle="We'll detect the server settings for you."
			actions={
				<>
					<Button variant="secondary" onClick={onBack}>
						Back
					</Button>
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
	imapConfig,
	smtpConfig,
	username,
	password,
	onGoToInbox,
}: {
	flow: Flow;
	email: string;
	displayName: string;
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
									{inboxSynced.toLocaleString()} / {inboxTotal.toLocaleString()}{" "}
									messages
								</span>
							</div>
							<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
								<div
									className="h-full rounded-full bg-primary transition-all duration-500"
									style={{ width: `${Math.max(2, inboxProgress * 100)}%` }}
								/>
							</div>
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
	/** Opens with "Another mail account" picked, for a person who has no mail yet. */
	startsWithMail?: boolean;
	/** Opens on a provider's sign-in that has to be done again. */
	signInTask?: SignInTask;
	/** A provider's sign-in ended well in another window. */
	onSignedIn: (accountId: string) => void;
	microsoftReturn?: MicrosoftReturn;
}

export interface MicrosoftRefusal {
	kind: "refused";
	message: string;
	email?: string;
	services?: AccountService[];
	reconnect: boolean;
}

export type MicrosoftReturn =
	| { kind: "connected"; accountId: string }
	| MicrosoftRefusal;

const initialStep = (
	skipWelcome: boolean,
	signInTask: SignInTask | undefined,
	microsoftReturn: MicrosoftReturn | undefined,
): StepId => {
	if (signInTask) return "sign-in";
	if (microsoftReturn?.kind === "connected") return "microsoft-granted";
	if (microsoftReturn?.kind === "refused") return "microsoft-email";
	return skipWelcome ? "connector" : "welcome";
};

const EMPTY_STATE: WizardState = {
	email: "",
	displayName: "",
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
	startsWithMail = false,
	signInTask,
	onSignedIn,
	microsoftReturn,
}: OnboardingWizardProps) {
	useHoldUpdates();
	const { data: config } = useQuery(configOperationsGetConfigOptions());
	const providers = signInProvidersOf(config);
	const [step, setStep] = useState<StepId>(
		initialStep(skipWelcome, signInTask, microsoftReturn),
	);
	const [picked, setPicked] = useState<ConnectorChoice | undefined>(
		signInTask?.provider.key ??
			(microsoftReturn && MICROSOFT.key) ??
			(startsWithMail ? IMAP : undefined),
	);
	const connector = picked ?? providers[0]?.key ?? IMAP;
	const [task, setTask] = useState(signInTask);
	const provider = [...providers, ...(task ? [task.provider] : [])].find(
		({ key }) => key === connector,
	);
	const [microsoftRefusal, setMicrosoftRefusal] = useState<
		MicrosoftRefusal | undefined
	>(microsoftReturn?.kind === "refused" ? microsoftReturn : undefined);
	const [microsoftAccountId, setMicrosoftAccountId] = useState<string | null>(
		microsoftReturn?.kind === "connected" ? microsoftReturn.accountId : null,
	);
	const [state, setState] = useState<WizardState>(EMPTY_STATE);

	// Welcome → Connector
	const handleWelcomeStart = useCallback(() => setStep("connector"), []);

	// Connector → Address (IMAP path) or a provider's sign-in, or cancel
	const connectorPath = provider
		? PROVIDER_PATH
		: connector === IMAP
			? IMAP_PATH
			: MICROSOFT_PATH;
	const handleConnectorContinue = () => {
		setPicked(connector);
		setTask(provider && { provider, services: provider.services });
		setStep(connectorPath[1]);
	};
	const handleConnectorBack = useCallback(() => {
		if (skipWelcome) {
			onCancel?.();
		} else {
			setStep("welcome");
		}
	}, [skipWelcome, onCancel]);

	// Address → Servers
	const handleAddressContinue = useCallback(
		(email: string, displayName: string, result: DiscoveryResult | null) => {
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

	const path: readonly StepId[] = skipWelcome
		? connectorPath
		: ["welcome", ...connectorPath];
	const activeStep = path.indexOf(step);

	const goTo = (next: StepId) => {
		setMicrosoftRefusal(undefined);
		setTask((now) => now && { ...now, wrong: undefined });
		setStep(next);
	};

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
		if (id === "connector" && providers.length > 0)
			return {
				title: "Account",
				description: "Choose where your mail or calendar is.",
			};
		return STEPS[id];
	};

	const flow: Flow = {
		title: skipWelcome ? "Add an account" : "Set up Remit",
		steps: stepsAround(
			path.map(stepOf),
			activeStep,
			step === "sync" || step === "microsoft-granted",
		),
		activeStep,
		onStepChange: (index) => goTo(path[index]),
		onExit: step === "welcome" ? undefined : leave,
	};

	const microsoftSignIn = (
		<StepMicrosoftEmail
			flow={flow}
			refusal={microsoftRefusal}
			onBack={() => goTo("connector")}
			onConnected={(accountId) => {
				setMicrosoftAccountId(accountId);
				setStep("microsoft-granted");
			}}
		/>
	);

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
					onContinue={handleConnectorContinue}
					onBack={handleConnectorBack}
					showBack={!skipWelcome}
				/>
			);

		case "sign-in":
			return task ? (
				<ProviderSignInStep
					flow={flow}
					task={task}
					onBack={() => goTo("connector")}
					onConnected={onSignedIn}
				/>
			) : null;

		case "microsoft-email":
			return microsoftSignIn;

		case "microsoft-granted":
			if (microsoftAccountId === null) return microsoftSignIn;
			return (
				<StepMicrosoftGranted
					flow={flow}
					accountId={microsoftAccountId}
					onSignInAgain={() => setStep("microsoft-email")}
					onContinue={(accountId, syncsMail) => {
						if (syncsMail) handleGoToInbox(accountId);
						else onComplete(accountId);
					}}
				/>
			);

		case "address":
			return (
				<StepAddress
					flow={flow}
					initialEmail={state.email}
					initialDisplayName={state.displayName}
					onContinue={handleAddressContinue}
					onBack={() => setStep("connector")}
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
					imapConfig={state.imapConfig}
					smtpConfig={state.smtpConfig}
					username={state.username}
					password={state.password}
					onGoToInbox={handleGoToInbox}
				/>
			);
	}
}
