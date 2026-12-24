import { stepsAround } from "@remit/ui";
import { Server } from "@remit/ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { type ComponentProps, useState } from "react";
import { expect, within } from "storybook/test";
import "../../lib/client";
import {
	groupReportSections,
	pendingFolders,
	readFailure,
	sectionResults,
	writeFailure,
} from "../../lib/config-import";
import { NetworkError } from "../../lib/network-error";
import { onboardingHandlers } from "../../mocks/story-frame/onboarding-handlers";
import {
	ConnectionTestStep,
	CredentialsStep,
} from "../onboarding/credential-steps";
import type { Flow } from "../onboarding/FlowStep";
import { StepWelcome } from "../onboarding/OnboardingWizard";
import { whyItFailed } from "../settings/account-form-helpers";
import { ConfigExportCard } from "../settings/ConfigExportCard";
import {
	accountsAllConnected,
	accountsAllPending,
	accountsOneFailed,
	CONFIG_FILE_NAME,
	cleanRunReport,
	dryRunReport,
	importedAccounts,
	nothingLandedImportReport,
	partialImportReport,
	rejectedReports,
} from "./config-import.fixtures";
import {
	AccountCredentialsList,
	IMPORT_STEPS,
	StepAccountReconnectMicrosoft,
	StepChooseFile,
	StepCredentialsOverview,
	StepDryRunReport,
	StepFileRejected,
	StepPartialImport,
	StepPendingFolders,
} from "./steps";

const meta: Meta = {
	title: "Playground/Shipped/Import/Config import",
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story) => (
			<div className="flex h-dvh flex-col bg-background font-sans text-foreground">
				<Story />
			</div>
		),
	],
};
export default meta;

type Story = StoryObj;

const importFlow = (activeStep: number): Flow => ({
	title: "Import a config file",
	steps: stepsAround(IMPORT_STEPS, activeStep, activeStep > 1),
	activeStep,
	onStepChange: () => undefined,
	onExit: () => undefined,
});

/** While the server writes, the earlier step and Exit are closed. */
const writingFlow: Flow = {
	...importFlow(1),
	steps: stepsAround(IMPORT_STEPS, 1, true),
	onExit: undefined,
};

const welcomeFlow: Flow = {
	title: "Set up Remit",
	steps: [{ title: "Welcome", description: "What Remit does." }],
	activeStep: 0,
	onStepChange: () => undefined,
};

const rejectionFor = (key: keyof typeof rejectedReports) => {
	const failure = readFailure(rejectedReports[key]);
	if (!failure) throw new Error(`fixture ${key} carries no blocking error`);
	return failure;
};

const dryRunSections = groupReportSections(dryRunReport.items);

/**
 * Click-through walkthrough of the happy path: pick a file, read the dry run,
 * hand over the credentials the file does not carry, land on the folders that
 * are still waiting. "Go to inbox" loops back so it isn't a dead end.
 */
function ConfigImportWalkthrough() {
	const [index, setIndex] = useState(0);
	const back = () => setIndex((i) => Math.max(i - 1, 0));

	const screens = [
		<StepWelcome
			flow={welcomeFlow}
			key="entry"
			onStart={() => undefined}
			onImportConfig={() => setIndex(1)}
		/>,
		<StepChooseFile
			flow={importFlow(0)}
			key="file"
			file={{ name: CONFIG_FILE_NAME, size: 18_432 }}
			ready
			onNext={() => setIndex(2)}
		/>,
		<StepDryRunReport
			flow={importFlow(1)}
			key="report"
			sections={dryRunSections}
			fileName={CONFIG_FILE_NAME}
			onBack={back}
			onNext={() => setIndex(3)}
		/>,
		<StepCredentialsOverview
			flow={importFlow(2)}
			key="credentials"
			accounts={importedAccounts}
			onNext={() => setIndex(4)}
		/>,
		<StepPendingFolders
			flow={importFlow(3)}
			key="folders"
			folders={pendingFolders(dryRunReport)}
			onNext={() => setIndex(0)}
		/>,
	];

	return screens[index];
}

/** Full click-through: onboarding entry through to the pending folders. */
export const Walkthrough: Story = {
	render: () => <ConfigImportWalkthrough />,
};

/** Onboarding: importing sits beside adding the first account, not under it. */
export const OnboardingEntry: Story = {
	render: () => (
		<StepWelcome
			flow={welcomeFlow}
			onStart={() => undefined}
			onImportConfig={() => undefined}
		/>
	),
};

/** Same entry at phone width. */
export const OnboardingEntryPhone: Story = {
	globals: { viewport: { value: "mobile" } },
	render: () => (
		<StepWelcome
			flow={welcomeFlow}
			onStart={() => undefined}
			onImportConfig={() => undefined}
		/>
	),
};

/** Drop target at rest. */
export const ChooseFile: Story = {
	render: () => <StepChooseFile flow={importFlow(0)} />,
};

/** A file is over the drop target. */
export const ChooseFileDragging: Story = {
	render: () => <StepChooseFile flow={importFlow(0)} state="dragging" />,
};

/** A file is chosen and parsed; the check is armed, nothing has been sent. */
export const ChooseFileChosen: Story = {
	render: () => (
		<StepChooseFile
			flow={importFlow(0)}
			file={{ name: CONFIG_FILE_NAME, size: 18_432 }}
			ready
		/>
	),
};

/** The browser is still pulling the file off disk — there is nothing to send yet. */
export const ChooseFileReading: Story = {
	render: () => (
		<StepChooseFile
			flow={importFlow(0)}
			state="reading"
			file={{ name: CONFIG_FILE_NAME, size: 18_432 }}
		/>
	),
};

/** The dry run is in flight against the server. */
export const ChooseFileChecking: Story = {
	render: () => (
		<StepChooseFile
			flow={importFlow(0)}
			state="checking"
			file={{ name: CONFIG_FILE_NAME, size: 18_432 }}
			ready
		/>
	),
};

/** A file that is not JSON at all, refused before anything leaves the browser. */
export const ChooseFileNotJson: Story = {
	render: () => (
		<StepChooseFile
			flow={importFlow(0)}
			file={{ name: "vakantiefotos.zip", size: 4_194_304 }}
			failure={{
				title: "That file is not JSON",
				explanation:
					"vakantiefotos.zip could not be read as JSON at all, so there is nothing in it to import.",
				fix: "Pick the .json file written by Settings › Advanced, or by remit config save.",
				raw: "Unexpected token 'P', \"PK...\" is not valid JSON",
			}}
		/>
	),
};

/**
 * The dry run: every section with a per-entry verdict, and a stated reason
 * under everything that will not land.
 */
export const DryRunReport: Story = {
	render: () => (
		<StepDryRunReport
			flow={importFlow(1)}
			sections={dryRunSections}
			fileName={CONFIG_FILE_NAME}
			warnings={dryRunReport.warnings.map((warning) => warning.message)}
		/>
	),
};

/** A fresh instance — the same file with nothing to skip or reject. */
export const DryRunReportCleanInstance: Story = {
	render: () => (
		<StepDryRunReport
			flow={importFlow(1)}
			sections={groupReportSections(cleanRunReport.items)}
			fileName={CONFIG_FILE_NAME}
		/>
	),
};

/** The apply is in flight; the control says so rather than going quiet. */
export const DryRunReportApplying: Story = {
	render: () => (
		<StepDryRunReport
			flow={writingFlow}
			sections={dryRunSections}
			fileName={CONFIG_FILE_NAME}
			applying
		/>
	),
};

/**
 * A file from a newer Reader carrying a section this one does not know. It gets
 * its own heading rather than being filed under a section we recognise, because
 * telling someone their settings landed somewhere they did not is the failure
 * the whole format exists to prevent.
 */
export const DryRunReportUnknownSection: Story = {
	render: () => (
		<StepDryRunReport
			flow={importFlow(1)}
			sections={groupReportSections([
				...dryRunReport.items,
				{
					section: "messageDecisions",
					key: "3.412 message labels",
					verdict: "created",
				},
			])}
			fileName={CONFIG_FILE_NAME}
		/>
	),
};

/** Dry run at phone width — the verdict badges wrap rather than clip. */
export const DryRunReportPhone: Story = {
	globals: { viewport: { value: "mobile" } },
	render: () => (
		<StepDryRunReport
			flow={importFlow(1)}
			sections={dryRunSections}
			fileName={CONFIG_FILE_NAME}
		/>
	),
};

/**
 * A household's worth of rules and senders, on the 1512×827 laptop where this
 * report was found running off the bottom of the screen with "Import n changes"
 * unreachable below it (#1021). The report scrolls inside the card; the
 * verdict summary at the top and the import button at the bottom both stay put.
 */
export const DryRunReportLongShortViewport: Story = {
	globals: { viewport: { value: "laptopShort" } },
	render: () => (
		<StepDryRunReport
			flow={importFlow(1)}
			sections={groupReportSections(
				Array.from({ length: 6 }, () => dryRunReport.items).flat(),
			)}
			fileName={CONFIG_FILE_NAME}
		/>
	),
};

/** The warning is part of the preview, alongside every proposed change. */
export const AlreadyConfigured: Story = {
	render: () => (
		<StepDryRunReport
			flow={importFlow(1)}
			sections={dryRunSections}
			fileName={CONFIG_FILE_NAME}
			warnings={[
				"This preview merges into the configuration already here. Existing accounts get the file's server settings, and an account whose server changes may need its password again. Nothing changes until you apply.",
			]}
		/>
	),
};

/** Two of three accounts cannot sync until someone signs in. */
export const CredentialsOverview: Story = {
	render: () => (
		<StepCredentialsOverview flow={importFlow(2)} accounts={importedAccounts} />
	),
};

/** Straight after the import: no account has credentials yet. */
export const CredentialsOverviewAllPending: Story = {
	render: () => (
		<StepCredentialsOverview
			flow={importFlow(2)}
			accounts={accountsAllPending}
		/>
	),
};

/** The import is done and the accounts are being read again. */
export const CredentialsOverviewLoading: Story = {
	render: () => (
		<StepCredentialsOverview flow={importFlow(2)} accounts={undefined} />
	),
};

/** The accounts could not be read after the import. */
export const CredentialsOverviewNotRead: Story = {
	render: () => (
		<StepCredentialsOverview
			flow={importFlow(2)}
			accounts={undefined}
			readFailure={{
				error: new Error("The server did not answer."),
				onRetry: () => undefined,
			}}
		/>
	),
};

/** A password was entered and the server refused it — the row says why. */
export const CredentialsOverviewSignInFailed: Story = {
	render: () => (
		<StepCredentialsOverview
			flow={importFlow(2)}
			accounts={accountsOneFailed}
		/>
	),
};

/** A Microsoft reconnect is in flight; its row is busy, the rest are live. */
export const CredentialsOverviewRedirecting: Story = {
	render: () => (
		<StepCredentialsOverview
			flow={importFlow(2)}
			accounts={importedAccounts}
			busyAccountId="acct-work"
		/>
	),
};

/** Every account connected — the step is finally satisfiable. */
export const CredentialsOverviewComplete: Story = {
	render: () => (
		<StepCredentialsOverview
			flow={importFlow(2)}
			accounts={accountsAllConnected}
		/>
	),
};

/** The same account rows as they read in Settings, outside the wizard. */
export const AccountsNeedingCredentialsInSettings: Story = {
	render: () => (
		<div className="min-h-dvh bg-background p-6 font-sans">
			<div className="max-w-2xl">
				<AccountCredentialsList accounts={accountsOneFailed} />
			</div>
		</div>
	),
};

const passwordStepProps = {
	title: "Sign in to shop@example.net",
	subtitle: "Account 2 of 3 · mail.example.net:993",
	email: "shop@example.net",
	username: "shop@example.net",
	password: "",
	continueLabel: "Test and continue",
	notice: (
		<div className="flex items-center gap-2 text-xs text-muted-foreground">
			<Server className="size-3.5" />
			Server settings came from the config file — edit them in Settings if they
			are wrong.
		</div>
	),
	onContinue: () => undefined,
	onBack: () => undefined,
	onChange: () => undefined,
};

/** Password entry for one imported IMAP account. */
export const AccountPassword: Story = {
	render: () => <CredentialsStep flow={importFlow(2)} {...passwordStepProps} />,
};

/** The account sends with a login of its own, so it needs both passwords. */
export const AccountPasswordForSending: Story = {
	render: () => (
		<CredentialsStep
			flow={importFlow(2)}
			{...passwordStepProps}
			smtpLogin={{ username: "sender@example.net", host: "smtp.example.net" }}
		/>
	),
};

/** A narrow phone with the keyboard open: what the field is for stays readable. */
export const AccountPasswordForSendingKeyboard: Story = {
	globals: { viewport: { value: "mobileNarrow", isRotated: false } },
	render: () => (
		<div className="flex h-105 flex-col">
			<CredentialsStep
				flow={importFlow(2)}
				{...passwordStepProps}
				smtpLogin={{
					username: "sender@example.net",
					host: "smtp.example.net",
					isOff: true,
				}}
			/>
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		canvas.getByLabelText("Password for sending mail").focus();
		const sentence = canvas.getByText(/When you turn it on, mail goes out as/);
		const button = canvas.getByRole("button", { name: "Test and continue" });
		await expect(sentence.getBoundingClientRect().bottom).toBeLessThan(
			button.getBoundingClientRect().top,
		);
	},
};

/** The connection was lost while the passwords were saved. */
export const AccountPasswordNotSaved: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	render: () => (
		<CredentialsStep
			flow={importFlow(2)}
			{...passwordStepProps}
			password="mailbox-password"
			error={whyItFailed(new NetworkError(new TypeError("Failed to fetch")))}
		/>
	),
};

const connectionTestProps = {
	flow: importFlow(2),
	email: "shop@example.net",
	imapConfig: { host: "mail.example.net", port: 993, security: "tls" },
	smtpConfig: { host: "smtp.example.net", port: 465, security: "tls" },
	username: "shop@example.net",
	password: "mailbox-password",
	credentialsBackLabel: "Back to the password",
	serversBackLabel: "Back to the password",
	successLabel: "Save and continue",
	onSuccess: () => undefined,
	onBackToCredentials: () => undefined,
	onBackToServers: () => undefined,
} satisfies ComponentProps<typeof ConnectionTestStep>;

/** Sending is turned off, so only the server for reading mail gets a check. */
export const ConnectionTestSendingOff: Story = {
	parameters: { msw: { handlers: onboardingHandlers() } },
	render: () => (
		<QueryClientProvider client={new QueryClient()}>
			<ConnectionTestStep
				{...connectionTestProps}
				smtpUntested="Not tested: sending is turned off"
			/>
		</QueryClientProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Connection verified")).toBeVisible();
		await expect(
			canvas.getByText("Not tested: sending is turned off"),
		).toBeVisible();
	},
};

export const ConnectionTestSendingOffPhone: Story = {
	...ConnectionTestSendingOff,
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** No server for sending, so there was nothing to test and it gets no check. */
export const ConnectionTestSendingNotSetUp: Story = {
	parameters: { msw: { handlers: onboardingHandlers() } },
	render: () => (
		<QueryClientProvider client={new QueryClient()}>
			<ConnectionTestStep
				{...connectionTestProps}
				smtpConfig={{ host: "", port: 587, security: "starttls" }}
			/>
		</QueryClientProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Connection verified")).toBeVisible();
		await expect(canvas.getByText(/^Not set up/)).toBeVisible();
	},
};

/** Remit didn't answer, so neither mail server is marked. */
export const ConnectionTestNoAnswer: Story = {
	parameters: {
		msw: {
			handlers: [
				http.post("/api/accounts/test-connection", () => HttpResponse.error()),
			],
		},
	},
	render: () => (
		<QueryClientProvider client={new QueryClient()}>
			<ConnectionTestStep {...connectionTestProps} />
		</QueryClientProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(/Check your internet connection and try again/),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
	},
};

export const ConnectionTestNoAnswerPhone: Story = {
	...ConnectionTestNoAnswer,
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** Retry after a refused password: the server's own words, then the fix. */
export const AccountPasswordRejected: Story = {
	render: () => (
		<CredentialsStep
			flow={importFlow(2)}
			{...passwordStepProps}
			error="535 5.7.8 Authentication credentials invalid. this server wants the mailbox password, not your control-panel login."
		/>
	),
};

/** The Microsoft branch: no token travels in a config file. */
export const AccountReconnectMicrosoft: Story = {
	render: () => (
		<StepAccountReconnectMicrosoft
			flow={importFlow(2)}
			account={importedAccounts[2]}
			position={3}
			total={3}
		/>
	),
};

/** Microsoft sign-in stopped at the tenant's admin-consent screen. */
export const AccountReconnectMicrosoftBlocked: Story = {
	render: () => (
		<StepAccountReconnectMicrosoft
			flow={importFlow(2)}
			account={importedAccounts[2]}
			position={3}
			total={3}
			error="Microsoft stopped the sign-in: your organisation requires an administrator to approve Reader. Ask IT to approve it, then reconnect."
		/>
	),
};

/** Imported settings that name folders discovery has not produced yet. */
export const PendingFolders: Story = {
	render: () => (
		<StepPendingFolders
			flow={importFlow(3)}
			folders={pendingFolders(dryRunReport)}
		/>
	),
};

/** Nothing left waiting: every folder the file named already resolved. */
export const PendingFoldersNone: Story = {
	render: () => <StepPendingFolders flow={importFlow(3)} folders={[]} />,
};

/** Not a Reader config file at all. */
export const RejectedWrongFileKind: Story = {
	render: () => (
		<StepFileRejected
			flow={importFlow(0)}
			failure={rejectionFor("wrongKind")}
		/>
	),
};

/** Written by a newer Reader — update before importing. */
export const RejectedNewerSchema: Story = {
	render: () => (
		<StepFileRejected
			flow={importFlow(0)}
			failure={rejectionFor("newerSchema")}
		/>
	),
};

/** Keys this version does not know: refused rather than silently ignored. */
export const RejectedUnknownKey: Story = {
	render: () => (
		<StepFileRejected
			flow={importFlow(0)}
			failure={rejectionFor("unknownKey")}
		/>
	),
};

/** The file carries a password: rejected outright, never quietly stripped. */
export const RejectedCredentialField: Story = {
	render: () => (
		<StepFileRejected
			flow={importFlow(0)}
			failure={rejectionFor("credentialField")}
		/>
	),
};

/**
 * The same stop, with a server that did not say where. Nothing here may read
 * "landed": the reader has to go and look, and the screen says so.
 */
export const PartiallyLandedImportUnnamed: Story = {
	render: () => {
		const report = {
			...partialImportReport,
			errors: [
				{ code: "import_write_failed", message: "the store refused the write" },
			],
		};
		return (
			<StepPartialImport
				flow={importFlow(1)}
				results={sectionResults(report)}
				message={writeFailure(report)?.message ?? ""}
				raw="import_write_failed: the store refused the write"
				nothingLanded={!report.applied}
			/>
		);
	},
};

/** An import that stopped half-way, saying exactly what landed. */
export const PartiallyLandedImport: Story = {
	render: () => (
		<StepPartialImport
			flow={importFlow(1)}
			results={sectionResults(partialImportReport)}
			message={writeFailure(partialImportReport)?.message ?? ""}
			raw={`import_write_failed: ${writeFailure(partialImportReport)?.message ?? ""}`}
			nothingLanded={!partialImportReport.applied}
		/>
	),
};

/** The retry is in flight; both buttons wait for the server. */
export const PartiallyLandedImportRetrying: Story = {
	render: () => (
		<StepPartialImport
			flow={writingFlow}
			results={sectionResults(partialImportReport)}
			message={writeFailure(partialImportReport)?.message ?? ""}
			raw={`import_write_failed: ${writeFailure(partialImportReport)?.message ?? ""}`}
			nothingLanded={!partialImportReport.applied}
			applying
		/>
	),
};

/**
 * The same stop with no section written — the first write was the one that
 * failed. No section may carry a
 * tick, and the screen counts nothing as landed.
 */
export const NothingLandedImport: Story = {
	render: () => (
		<StepPartialImport
			flow={importFlow(1)}
			results={sectionResults(nothingLandedImportReport)}
			message={writeFailure(nothingLandedImportReport)?.message ?? ""}
			raw={`import_write_failed: ${writeFailure(nothingLandedImportReport)?.message ?? ""}`}
			nothingLanded={!nothingLandedImportReport.applied}
		/>
	),
};

/** Settings → Advanced: the export half of the pair. */
export const ExportCard: Story = {
	render: () => (
		<div className="min-h-dvh bg-background p-6 font-sans">
			<ConfigExportCard fileName="reader-config.2026-08-28.json" />
		</div>
	),
};

/** The export is being read; the button says so rather than going quiet. */
export const ExportCardDownloading: Story = {
	render: () => (
		<div className="min-h-dvh bg-background p-6 font-sans">
			<ConfigExportCard
				fileName="reader-config.2026-08-28.json"
				state="downloading"
			/>
		</div>
	),
};

/** The export failed — a dead download button would be the worse outcome. */
export const ExportCardFailed: Story = {
	render: () => (
		<div className="min-h-dvh bg-background p-6 font-sans">
			<ConfigExportCard
				fileName="reader-config.2026-08-28.json"
				state="failed"
				error="500 Internal Server Error — GET /config/export: sender store unreadable"
			/>
		</div>
	),
};
