import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapQuarantineResponse,
	RemitImapSyncWarningResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	FailureAlert,
	formatErrorMessage,
	formatQuarantineReport,
	formatSyncWarningReport,
	MessageReportPanel,
	type QuarantineEntry,
	QuarantineSection,
	quarantineIssueTitle,
	quarantineReportSections,
	Skeleton,
	type SyncWarningEntry,
	SyncWarningSection,
	syncWarningIssueTitle,
} from "@remit/ui";
import { Bug } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useResultFolderIndex } from "../../hooks/useResultFolderIndex";
import { useWarningsList } from "../../hooks/useWarningsAttention";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import { toQuarantineEntry } from "../../lib/quarantine-entries";
import type { ResultFolderIndex } from "../../lib/result-folder";
import { mailAccountsOf } from "../../lib/sign-in";
import { toSyncWarningEntry } from "../../lib/sync-warning-entries";

const EMPTY_QUARANTINE: readonly RemitImapQuarantineResponse[] = [];
const EMPTY_WARNINGS: readonly RemitImapSyncWarningResponse[] = [];

interface Reporting {
	report: string;
	issueUrl: string;
}

function openIssue(url: string): void {
	window.open(url, "_blank", "noopener,noreferrer");
}

function quarantineReporting(entry: QuarantineEntry): Reporting {
	return {
		report: formatQuarantineReport(entry),
		issueUrl: buildGitHubIssueUrl(
			buildBugReportContext({
				quarantine: quarantineReportSections(entry),
				title: quarantineIssueTitle(entry),
			}),
		),
	};
}

function syncWarningReporting(entry: SyncWarningEntry): Reporting {
	const report = formatSyncWarningReport(entry);
	return {
		report,
		issueUrl: buildGitHubIssueUrl(
			buildBugReportContext({
				syncWarning: report,
				title: syncWarningIssueTitle(entry),
			}),
		),
	};
}

function WarningsReadFailure({ error }: { error: unknown }) {
	return (
		<FailureAlert
			title="The warnings could not be read."
			error={`Mail may still be failing to sync or have been set aside — this page cannot say either way until it can read the list. Reporting this gets it fixed. ${formatErrorMessage(error)}`}
		>
			<Button
				variant="secondary"
				size="sm"
				onClick={() => openIssue(buildGitHubIssueUrl(buildBugReportContext()))}
			>
				<Bug />
				Report this
			</Button>
		</FailureAlert>
	);
}

export type WarningsRead =
	| { kind: "Pending" }
	| { kind: "Failed"; error: unknown }
	| {
			kind: "Ready";
			quarantine: readonly QuarantineEntry[];
			warnings: readonly SyncWarningEntry[];
			warningsTotal: number;
	  };

export interface WarningsPanelViewProps {
	read: WarningsRead;
}

export function WarningsPanelView({ read }: WarningsPanelViewProps) {
	const [reporting, setReporting] = useState<Reporting | null>(null);
	const [copyFailed, setCopyFailed] = useState(false);

	if (read.kind === "Pending") {
		return (
			<div role="status">
				<span className="sr-only">Checking for warnings…</span>
				<Skeleton className="h-24" />
			</div>
		);
	}

	if (read.kind === "Failed") return <WarningsReadFailure error={read.error} />;

	const handleCopy = (report: string) => {
		navigator.clipboard.writeText(report).then(
			() => {
				setCopyFailed(false);
				setReporting(null);
			},
			() => {
				setCopyFailed(true);
				setReporting(null);
			},
		);
	};

	return (
		<div className="space-y-6">
			{copyFailed && (
				<p role="alert" className="text-dense text-destructive">
					The report was not copied — this browser refused clipboard access. Cut
					the bug again and use Open on GitHub, which needs no clipboard.
				</p>
			)}
			<SyncWarningSection
				entries={read.warnings}
				total={read.warningsTotal}
				onReport={(entry) => setReporting(syncWarningReporting(entry))}
			/>
			<QuarantineSection
				entries={read.quarantine}
				onCutBug={(entry) => setReporting(quarantineReporting(entry))}
			/>
			<MessageReportPanel
				report={reporting?.report ?? null}
				issueUrl={reporting?.issueUrl ?? ""}
				onClose={() => setReporting(null)}
				onCopy={handleCopy}
			/>
		</div>
	);
}

function delimiterForMailbox(
	folders: ResultFolderIndex,
	mailboxId: string,
): string {
	return folders.get(mailboxId)?.hierarchyDelimiter ?? "";
}

export function WarningsPanel() {
	const list = useWarningsList();
	const config = useQuery(configOperationsGetConfigOptions());
	const accounts = useMemo(() => mailAccountsOf(config.data), [config.data]);
	const folders = useResultFolderIndex(accounts);

	const wireQuarantine = list.data?.entries ?? EMPTY_QUARANTINE;
	const wireWarnings = list.data?.warnings ?? EMPTY_WARNINGS;
	const quarantine = useMemo(
		() =>
			wireQuarantine.map((entry) =>
				toQuarantineEntry(
					entry,
					delimiterForMailbox(folders.index, entry.mailboxId),
				),
			),
		[wireQuarantine, folders.index],
	);
	const warnings = useMemo(
		() =>
			wireWarnings.map((warning) =>
				toSyncWarningEntry(warning, folders.index.get(warning.mailboxId)),
			),
		[wireWarnings, folders.index],
	);

	const read = readOf(
		list.error ?? config.error ?? folders.error,
		list.isPending || config.isPending || folders.isPending,
		{
			kind: "Ready",
			quarantine,
			warnings,
			warningsTotal: list.data?.warningsTotal ?? 0,
		},
	);

	return <WarningsPanelView read={read} />;
}

function readOf(
	error: unknown,
	isPending: boolean,
	ready: WarningsRead,
): WarningsRead {
	if (error) return { kind: "Failed", error };
	if (isPending) return { kind: "Pending" };
	return ready;
}
