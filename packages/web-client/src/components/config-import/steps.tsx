/**
 * The config import screens, one component per surface (#1021 stage 5).
 *
 * Every one of these is a pure function of props: the wizard around them owns
 * the file, the network and the step. That is what lets Storybook render each
 * state — including the ones that only exist when a server refuses something —
 * against the same components the app runs.
 */

import {
	Alert,
	AlertDescription,
	AlertTitle,
	Badge,
	Button,
	CheckRow,
	FailureAlert,
	WizardShell,
} from "@remit/ui";
import {
	CircleCheck,
	FileBraces,
	FolderClock,
	Inbox,
	Info,
	KeyRound,
	LoaderCircle,
	TriangleAlert,
	Upload,
} from "@remit/ui/icons";
import type { DragEvent, ReactNode } from "react";
import { useId, useRef } from "react";
import {
	countVerdicts,
	type FailureCopy,
	formatFileSize,
	type PendingFolder,
	type ReportSection,
	type SectionResult,
	verdictVariant,
} from "../../lib/config-import";

export const IMPORT_STEPS = ["File", "Review", "Credentials", "Folders"];

interface StepNav {
	onBack?: () => void;
	onNext?: () => void;
}

export function RawError({ children }: { children: string }) {
	return (
		<code className="block rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground">
			{children}
		</code>
	);
}

export interface ChosenFile {
	name: string;
	size: number;
}

/**
 * Where the file has got to. `reading` is the browser pulling it off disk;
 * `checking` is the dry run in flight at the server. They are different waits
 * with different failures, and a control that cannot tell them apart lands the
 * reader on a button that looks ready before there is anything to send.
 */
export type ChooseFileState = "idle" | "dragging" | "reading" | "checking";

export function StepChooseFile({
	state = "idle",
	file,
	ready = false,
	failure,
	onChoose,
	onDragStateChange,
	onNext,
}: {
	state?: ChooseFileState;
	file?: ChosenFile;
	/**
	 * A document has parsed and is there to send. Without it "Check the file"
	 * would offer to send what the browser has not finished reading, or what
	 * turned out not to be a configuration at all.
	 */
	ready?: boolean;
	/** A file that could not even be read as a configuration document. */
	failure?: FailureCopy;
	onChoose?: (file: File) => void;
	onDragStateChange?: (dragging: boolean) => void;
} & StepNav) {
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement>(null);
	const dragging = state === "dragging";
	const reading = state === "reading";
	const checking = state === "checking";
	const busy = reading || checking;

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		onDragStateChange?.(false);
		const dropped = event.dataTransfer.files.item(0);
		if (dropped) onChoose?.(dropped);
	};

	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={0}
			title="Import a config file"
			subtitle="Accounts, folder roles, rules, senders and appearance — everything except passwords."
			footer={
				<>
					<span className="text-xs text-faint">
						Nothing is written until you have seen what will change.
					</span>
					<Button disabled={busy || !ready} onClick={onNext}>
						{busy && <LoaderCircle className="size-3.5 animate-spin" />}
						{reading ? "Reading…" : checking ? "Checking…" : "Check the file"}
					</Button>
				</>
			}
		>
			<div className="space-y-4">
				{failure && (
					<div className="space-y-2">
						<FailureAlert title={failure.title} error={failure.explanation} />
						<p className="text-dense text-muted-foreground">{failure.fix}</p>
						<RawError>{failure.raw}</RawError>
					</div>
				)}
				{/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: the drop target's keyboard and pointer route is the Choose file control inside it; the drag handlers add a second way in, never the only one */}
				{/* biome-ignore lint/a11y/noStaticElementInteractions: same — dropping is an alternative to a control that is already focusable and labelled */}
				<div
					onDragOver={(event) => {
						event.preventDefault();
						onDragStateChange?.(true);
					}}
					onDragLeave={() => onDragStateChange?.(false)}
					onDrop={handleDrop}
					className={
						dragging
							? "flex flex-col items-center gap-3 rounded-md border-2 border-dashed border-primary tint [--c:var(--fabric-primary)] px-4 py-9 text-center"
							: "flex flex-col items-center gap-3 rounded-md border-2 border-dashed border-border px-4 py-9 text-center"
					}
				>
					<span className="flex size-11 items-center justify-center rounded-md bg-muted">
						<Upload className="size-5 text-muted-foreground" />
					</span>
					<div>
						<p className="text-dense font-medium text-foreground">
							{dragging
								? "Drop it here"
								: "Drop a config file here, or choose one"}
						</p>
						<p className="mt-1 text-xs text-faint">
							A .json file written by Reader — up to 2 MB.
						</p>
					</div>
					<input
						ref={inputRef}
						id={inputId}
						type="file"
						accept="application/json,.json"
						className="sr-only"
						onChange={(event) => {
							const picked = event.target.files?.item(0);
							if (picked) onChoose?.(picked);
						}}
					/>
					<Button
						variant="secondary"
						size="sm"
						onClick={() => inputRef.current?.click()}
					>
						Choose file
					</Button>
				</div>
				{file && (
					<div className="flex items-start gap-3 rounded-md border border-border px-3 py-2.5">
						<FileBraces className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						<div className="min-w-0">
							<p className="truncate text-dense text-foreground">{file.name}</p>
							<p className="mt-0.5 text-xs text-faint">
								{formatFileSize(file.size)} ·{" "}
								{reading
									? "reading it from disk"
									: checking
										? "checking it against this instance"
										: ready
											? "ready to check — nothing has been sent yet"
											: "not a configuration this instance can read"}
							</p>
						</div>
					</div>
				)}
				<p className="text-xs text-faint">
					Export one from Settings → Advanced on the instance you are moving
					from, or run{" "}
					<code className="rounded-md bg-muted px-1 py-0.5">
						remit config save
					</code>{" "}
					on its host.
				</p>
			</div>
		</WizardShell>
	);
}

function VerdictSummary({ sections }: { sections: ReportSection[] }) {
	const counts = countVerdicts(
		sections.flatMap((section) =>
			section.entries.map((entry) => ({
				section: section.id,
				key: entry.label,
				verdict: entry.verdict,
			})),
		),
	);
	return (
		<div className="flex flex-wrap gap-1.5">
			{(["created", "updated", "unchanged", "skipped", "rejected"] as const)
				.filter((verdict) => counts[verdict] > 0)
				.map((verdict) => (
					<Badge key={verdict} variant={verdictVariant[verdict]}>
						{counts[verdict]} {verdict}
					</Badge>
				))}
		</div>
	);
}

function SectionReport({ section }: { section: ReportSection }) {
	return (
		<section>
			<h2 className="text-dense font-semibold text-foreground">
				{section.title}
			</h2>
			<ul className="mt-1.5 divide-y divide-border">
				{section.entries.map((entry) => (
					<li key={entry.id} className="flex items-start gap-3 py-2">
						<Badge
							variant={verdictVariant[entry.verdict]}
							className="mt-0.5 shrink-0"
						>
							{entry.verdict}
						</Badge>
						<div className="min-w-0">
							<p className="text-dense text-foreground">{entry.label}</p>
							{entry.reason && (
								<p
									className={
										entry.verdict === "rejected"
											? "mt-1 text-xs text-destructive"
											: "mt-1 text-xs text-warning"
									}
								>
									{entry.reason}
								</p>
							)}
						</div>
					</li>
				))}
			</ul>
		</section>
	);
}

export function StepDryRunReport({
	sections,
	fileName,
	warnings = [],
	applying = false,
	onBack,
	onNext,
}: {
	sections: ReportSection[];
	fileName: string;
	/** Non-blocking notes worth reading before the write, e.g. a missing folder. */
	warnings?: string[];
	applying?: boolean;
} & StepNav) {
	const counts = countVerdicts(
		sections.flatMap((section) =>
			section.entries.map((entry) => ({
				section: section.id,
				key: entry.label,
				verdict: entry.verdict,
			})),
		),
	);
	const willWrite = counts.created + counts.updated;
	const held = counts.skipped + counts.rejected;
	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={1}
			title="What this file will change"
			subtitle={`${fileName} · nothing has been written yet.`}
			footer={
				<>
					<Button variant="ghost" onClick={onBack}>
						Choose another file
					</Button>
					<Button disabled={applying} onClick={onNext}>
						{applying && <LoaderCircle className="size-3.5 animate-spin" />}
						{applying ? "Importing…" : `Import ${willWrite} changes`}
					</Button>
				</>
			}
		>
			<div className="space-y-5">
				<VerdictSummary sections={sections} />
				{held > 0 && (
					<Alert className="*:[svg]:text-warning">
						<TriangleAlert aria-hidden="true" />
						<AlertTitle>{held} entries will not be imported.</AlertTitle>
						<AlertDescription>
							Each says why below — read them before you continue, because
							nothing here retries on its own.
						</AlertDescription>
					</Alert>
				)}
				{warnings.length > 0 && (
					<ul className="space-y-1 text-xs text-warning">
						{warnings.map((warning) => (
							<li key={warning}>{warning}</li>
						))}
					</ul>
				)}
				{sections.map((section) => (
					<SectionReport key={section.id} section={section} />
				))}
			</div>
		</WizardShell>
	);
}

export type CredentialState = "needed" | "entered" | "failed";

export interface ImportedAccount {
	accountId: string;
	address: string;
	displayName: string;
	connector: "imap" | "microsoft";
	server: string;
	state: CredentialState;
	/** What went wrong on the last attempt, and the likely fix. */
	failure?: string;
}

function credentialBadge(state: CredentialState): ReactNode {
	if (state === "entered") return <Badge variant="success-light">ready</Badge>;
	if (state === "failed")
		return <Badge variant="destructive-light">sign-in failed</Badge>;
	return <Badge variant="destructive-light">credentials needed</Badge>;
}

export function AccountCredentialsList({
	accounts,
	busyAccountId,
	onOpen,
}: {
	accounts: ImportedAccount[];
	/** The account whose OAuth redirect is in flight. */
	busyAccountId?: string;
	onOpen?: (account: ImportedAccount) => void;
}) {
	return (
		<ul className="divide-y divide-border">
			{accounts.map((account) => (
				<li
					key={account.accountId}
					className={
						account.state === "entered"
							? "flex flex-wrap items-start justify-between gap-3 py-3"
							: "flex flex-wrap items-start justify-between gap-3 border-l-2 border-destructive tint [--c:var(--fabric-bad)] py-3 pl-3"
					}
				>
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<span className="text-dense font-medium text-foreground">
								{account.address}
							</span>
							{credentialBadge(account.state)}
						</div>
						<p className="mt-0.5 text-xs text-faint">
							{account.displayName} ·{" "}
							{account.connector === "microsoft"
								? "Microsoft 365"
								: "IMAP / SMTP"}{" "}
							· {account.server}
						</p>
						{account.state !== "entered" && (
							<p className="mt-1 text-xs text-destructive">
								{account.failure ??
									(account.connector === "microsoft"
										? "Config files never carry OAuth tokens. Reconnect with Microsoft to start syncing this account."
										: "Config files never carry passwords. Enter this mailbox's password to start syncing.")}
							</p>
						)}
					</div>
					{account.state !== "entered" && (
						<Button
							size="sm"
							disabled={busyAccountId === account.accountId}
							onClick={() => onOpen?.(account)}
						>
							{busyAccountId === account.accountId ? (
								<LoaderCircle className="size-3.5 animate-spin" />
							) : account.connector === "microsoft" ? (
								<Inbox className="size-3.5" />
							) : (
								<KeyRound className="size-3.5" />
							)}
							{busyAccountId === account.accountId
								? "Redirecting…"
								: account.connector === "microsoft"
									? "Reconnect"
									: account.state === "failed"
										? "Try again"
										: "Enter password"}
						</Button>
					)}
				</li>
			))}
		</ul>
	);
}

export function StepCredentialsOverview({
	accounts,
	busyAccountId,
	error,
	onOpen,
	onNext,
}: {
	accounts: ImportedAccount[];
	busyAccountId?: string;
	error?: string;
	onOpen?: (account: ImportedAccount) => void;
} & StepNav) {
	const outstanding = accounts.filter(
		(account) => account.state !== "entered",
	).length;
	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={2}
			title="These accounts need credentials"
			subtitle="The config file carries servers and settings. Passwords and Microsoft sign-ins it deliberately leaves out."
			footer={
				<>
					<span className="text-xs text-faint">
						{outstanding > 0
							? "Settings › Accounts keeps asking until every account is signed in."
							: "Every account can sync."}
					</span>
					<Button onClick={onNext}>
						{outstanding > 0 ? "Finish later" : "All accounts connected"}
					</Button>
				</>
			}
		>
			<div className="space-y-4">
				{error && <FailureAlert title={error} />}
				{outstanding > 0 && (
					<FailureAlert
						title={`${outstanding} of ${accounts.length} accounts cannot sync yet.`}
						error="They stay listed in Settings, marked like this, until you sign in — no mail arrives for them in the meantime."
					/>
				)}
				<AccountCredentialsList
					accounts={accounts}
					busyAccountId={busyAccountId}
					onOpen={onOpen}
				/>
			</div>
		</WizardShell>
	);
}

export function StepAccountReconnectMicrosoft({
	account,
	position,
	total,
	error,
	busy = false,
	onBack,
	onNext,
}: {
	account: ImportedAccount;
	position: number;
	total: number;
	error?: string;
	busy?: boolean;
} & StepNav) {
	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={2}
			title={`Reconnect ${account.address}`}
			subtitle={`Account ${position} of ${total} · Microsoft 365`}
			footer={
				<>
					<Button variant="ghost" onClick={onBack}>
						Back
					</Button>
					<Button disabled={busy} onClick={onNext}>
						{busy && <LoaderCircle className="size-3.5 animate-spin" />}
						{busy ? "Redirecting…" : "Sign in with Microsoft"}
					</Button>
				</>
			}
		>
			<div className="space-y-4">
				{error && <FailureAlert title={error} />}
				<Alert role="status">
					<Info aria-hidden="true" />
					<AlertDescription>
						A config file never carries an OAuth token — one only works for the
						instance it was granted to. Signing in here mints a fresh one for
						this instance.
					</AlertDescription>
				</Alert>
				<div className="rounded-md border border-border px-3 py-2.5">
					<p className="text-dense text-foreground">{account.displayName}</p>
					<p className="mt-0.5 text-xs text-faint">
						{account.address} · {account.server}
					</p>
				</div>
				<p className="text-xs text-faint">
					You will be sent to Microsoft and returned here. If your organisation
					requires admin approval, the sign-in stops there and this account
					keeps waiting.
				</p>
			</div>
		</WizardShell>
	);
}

export function StepPendingFolders({
	folders,
	onNext,
}: { folders: PendingFolder[] } & StepNav) {
	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={3}
			title={folders.length > 0 ? "Creating folders" : "Import finished"}
			subtitle={
				folders.length > 0
					? "The config names folders this account does not have yet. Reader creates them on the mail server."
					: "Everything in the file landed, and every folder it named resolved."
			}
			footer={
				<>
					<span className="text-xs text-faint">
						Folder discovery runs with every sync.
					</span>
					<Button onClick={onNext}>Go to inbox</Button>
				</>
			}
		>
			<div className="space-y-4">
				{folders.length > 0 ? (
					<>
						<Alert className="*:[svg]:text-warning">
							<TriangleAlert aria-hidden="true" />
							<AlertTitle>
								{folders.length} settings are imported but switched off.
							</AlertTitle>
							<AlertDescription>
								Reader creates each missing folder on the mail server the next
								time the account syncs, and turns the setting on once the server
								confirms it. A rule whose folder cannot be created stays off,
								and Settings → Filters says why.
							</AlertDescription>
						</Alert>
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<FolderClock className="size-4" />
							Folder discovery runs with every sync of the account.
						</div>
						<div className="divide-y divide-border">
							{folders.map((folder) => (
								<CheckRow
									key={`${folder.accountId ?? ""}-${folder.path}-${folder.waitingFor}`}
									label={folder.path}
									detail={folder.waitingFor}
									state="pending"
								/>
							))}
						</div>
					</>
				) : (
					<Alert role="status" className="*:[svg]:text-success">
						<CircleCheck aria-hidden="true" />
						<AlertDescription>
							Every account, rule, label and sender in the file is live on this
							instance.
						</AlertDescription>
					</Alert>
				)}
			</div>
		</WizardShell>
	);
}

export function StepFileRejected({
	failure,
	onBack,
}: { failure: FailureCopy } & StepNav) {
	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={0}
			title={failure.title}
			subtitle="Nothing was imported."
			footer={
				<>
					<span className="text-xs text-faint">
						This instance is unchanged.
					</span>
					<Button onClick={onBack}>Choose another file</Button>
				</>
			}
		>
			<div className="space-y-3">
				<FailureAlert title={failure.explanation} />
				<p className="text-dense text-foreground">{failure.fix}</p>
				<RawError>{failure.raw}</RawError>
			</div>
		</WizardShell>
	);
}

/**
 * A section nobody can vouch for reads as failed, never as pending: it is
 * finished, and an outcome the reader has to go and check for themselves is
 * not a quiet empty row. Pending is the empty row — nothing from the file went
 * into this section, whether the import never reached it or reached it and
 * wrote none of it — and it is the state that carries no tick.
 */
function resultState(state: SectionResult["state"]) {
	if (state === "landed") return "ok" as const;
	if (state === "failed" || state === "unknown") return "failed" as const;
	return "pending" as const;
}

export function StepPartialImport({
	results,
	message,
	raw,
	nothingLanded,
	onBack,
	onNext,
}: {
	results: SectionResult[];
	/** The server's own account of what survived, which only it knows. */
	message: string;
	raw: string;
	/** No section of the file was written — not that the instance is unchanged. */
	nothingLanded: boolean;
} & StepNav) {
	const landed = results.filter((result) => result.state === "landed").length;
	const unknown = results.some((result) => result.state === "unknown");
	return (
		<WizardShell
			steps={IMPORT_STEPS}
			activeStep={1}
			title={
				nothingLanded
					? "The import stopped, and nothing landed"
					: "The import stopped part-way"
			}
			subtitle={
				nothingLanded
					? "No section of the file was written."
					: unknown
						? "It did not say how far it got, so check Settings before importing again."
						: `${landed} of ${results.length} sections landed.`
			}
			footer={
				<>
					<Button variant="ghost" onClick={onBack}>
						Choose another file
					</Button>
					<Button onClick={onNext}>
						{nothingLanded ? "Try the import again" : "Retry the rest"}
					</Button>
				</>
			}
		>
			<div className="space-y-4">
				<FailureAlert title={message} />
				<p className="text-dense text-muted-foreground">
					Retrying is safe: an import folds into what is already here rather
					than replacing it, so what landed is recognised and left alone.
				</p>
				<div className="divide-y divide-border">
					{results.map((result) => (
						<CheckRow
							key={result.section}
							label={result.title}
							detail={result.detail}
							state={resultState(result.state)}
						/>
					))}
				</div>
				<RawError>{raw}</RawError>
			</div>
		</WizardShell>
	);
}
