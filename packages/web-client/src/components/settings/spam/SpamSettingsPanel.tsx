import {
	classificationStatsOperationsGetClassificationStatsOptions,
	userSettingsOperationsGetUserSettingsOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { unifiedThreadOperationsListAllThreads } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapSpamLabelPlacement,
	RemitImapSpamSettings,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	buttonVariants,
	CardTable,
	cn,
	FailureAlert,
	formatErrorMessage,
	formatSpamScore,
	LabelChip,
	Skeleton,
	SpamChartKey,
	SpamDailyChart,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Tabs,
	TabsList,
	TabsTrigger,
	topSpamReasonSentence,
} from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useId, useState } from "react";
import { useSaveClassification } from "../../../hooks/useClassificationSettings";
import { useJunkMailboxIds } from "../../../hooks/useJunkMailboxIds";
import { useSidebar } from "../../../hooks/useSidebar";
import { formatEmailDate } from "../../../lib/format";
import {
	flaggedVerdict,
	remitSpamLabel,
	spamReportHref,
} from "../../../lib/spam";
import {
	buildSpamOverview,
	overviewDays,
	spamOverviewSince,
} from "../../../lib/spam-overview";
import { inlineLink, NavLink } from "../../../routing";

const SECTION_TITLE =
	"text-xs font-semibold uppercase tracking-wider text-faint";

const LATEST_COUNT = 10;

function Section({
	title,
	children,
	aside,
}: {
	title: string;
	children: ReactNode;
	aside?: ReactNode;
}) {
	const id = useId();
	return (
		<section aria-labelledby={id} className="space-y-3">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h2 id={id} className={SECTION_TITLE}>
					{title}
				</h2>
				{aside}
			</div>
			{children}
		</section>
	);
}

/** A section’s load failure. */
function SectionFailure({
	title,
	error,
	onRetry,
}: {
	title: string;
	error: unknown;
	onRetry: () => void;
}) {
	const message = formatErrorMessage(error);
	return (
		<FailureAlert
			title={title}
			error={error}
			reportHref={spamReportHref(title, message)}
			onRetry={onRetry}
		/>
	);
}

function OverviewSection() {
	const [now] = useState(() => new Date());
	const stats = useQuery({
		...classificationStatsOperationsGetClassificationStatsOptions({
			query: { since: spamOverviewSince(now) },
		}),
	});
	const skeleton = (
		<>
			<Skeleton className="h-4 w-64" />
			<div className="grid gap-6 sm:grid-cols-2">
				<Skeleton className="h-32" />
				<Skeleton className="h-32" />
			</div>
		</>
	);

	if (stats.isPending)
		return <Section title="Last 30 days">{skeleton}</Section>;
	if (stats.isError) {
		return (
			<Section title="Last 30 days">
				<SectionFailure
					title="Couldn't count the last 30 days"
					error={stats.error}
					onRetry={() => void stats.refetch()}
				/>
			</Section>
		);
	}

	const overview = buildSpamOverview(stats.data, overviewDays(now));
	if (!overview.checkedAny) {
		return (
			<Section title="Last 30 days">
				<div className="rounded-md border border-border px-4 py-6 text-center">
					<p className="font-medium text-foreground">
						Remit has not checked any mail yet
					</p>
					<p className="mt-1 text-dense text-muted-foreground">
						Counts appear here once new mail arrives.
					</p>
				</div>
			</Section>
		);
	}
	return (
		<Section title="Last 30 days">
			<p className="text-dense text-foreground tabular-nums">
				{`Reached Spam ${overview.moved} · Warned ${overview.warned}`}
			</p>
			<div className="grid gap-6 sm:grid-cols-2">
				<SpamDailyChart title="Spam" tone="warning" days={overview.spam} />
				<SpamDailyChart
					title="Phishing"
					tone="danger"
					days={overview.phishing}
				/>
			</div>
			<ul className="flex list-none flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
				<li className="flex items-center gap-1.5">
					<SpamChartKey verdict="moved" />
					Reached the Move to Spam threshold
				</li>
				<li className="flex items-center gap-1.5">
					<SpamChartKey verdict="warned" />
					Warned
				</li>
			</ul>
		</Section>
	);
}

const latestOf = async (
	labelId: string,
): Promise<RemitImapThreadMessageResponse[]> => {
	const { data } = await unifiedThreadOperationsListAllThreads({
		query: { labelId, order: "desc", limit: LATEST_COUNT },
		throwOnError: true,
	});
	return data.items ?? [];
};

function LatestSection() {
	const junkMailboxIds = useJunkMailboxIds();
	const sidebar = useSidebar();
	const spamLabel = sidebar.labels.find((label) => label.name === "Spam");
	const phishingLabel = sidebar.labels.find(
		(label) => label.name === "Phishing",
	);
	const labelIds = [spamLabel, phishingLabel].flatMap((label) =>
		label ? [label.labelId] : [],
	);
	const latest = useQuery({
		queryKey: ["spam-settings", "latest-flagged", ...labelIds],
		queryFn: async () =>
			(await Promise.all(labelIds.map(latestOf)))
				.flat()
				.filter(
					(row) => !row.spamCleared && remitSpamLabel(row.labels) !== undefined,
				)
				.sort((a, b) => b.sentDate - a.sentDate)
				.slice(0, LATEST_COUNT),
		enabled: !sidebar.isPending && !sidebar.isError,
	});
	const skeleton = (
		<div className="space-y-2">
			{["a", "b", "c", "d"].map((key) => (
				<Skeleton key={key} className="h-10" />
			))}
		</div>
	);

	const failure = sidebar.isError
		? { error: sidebar.error, retry: () => void sidebar.refetch() }
		: latest.isError
			? { error: latest.error, retry: () => void latest.refetch() }
			: undefined;
	if (failure) {
		return (
			<Section title="Latest flagged">
				<SectionFailure
					title="Couldn't load the latest flagged mail"
					error={failure.error}
					onRetry={failure.retry}
				/>
			</Section>
		);
	}
	if (!latest.isSuccess) {
		return <Section title="Latest flagged">{skeleton}</Section>;
	}
	if (latest.data.length === 0) {
		return (
			<Section title="Latest flagged">
				<p className="text-dense text-muted-foreground">Nothing flagged yet.</p>
			</Section>
		);
	}

	return (
		<Section
			title="Latest flagged"
			aside={
				<span className="flex gap-4 text-dense">
					{spamLabel && (
						<NavLink
							to="/mail/label/$labelId"
							params={{ labelId: spamLabel.labelId }}
							className={inlineLink}
						>
							Review all in Spam
						</NavLink>
					)}
					{phishingLabel && (
						<NavLink
							to="/mail/label/$labelId"
							params={{ labelId: phishingLabel.labelId }}
							className={inlineLink}
						>
							Open Phishing
						</NavLink>
					)}
				</span>
			}
		>
			<CardTable>
				<Table className="text-dense">
					<TableHeader>
						<TableRow>
							<TableHead>Sender</TableHead>
							<TableHead>Subject and top reason</TableHead>
							<TableHead>Date</TableHead>
							<TableHead>Label</TableHead>
							<TableHead>Action</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{latest.data.map((row) => {
							const label = remitSpamLabel(row.labels);
							if (!label) return null;
							const verdict = flaggedVerdict(row.spamVerdict);
							return (
								<TableRow key={row.messageId}>
									<TableCell data-label="Sender">
										{row.fromName ?? row.fromEmail ?? "Unknown"}
									</TableCell>
									<TableCell
										data-label="Subject and top reason"
										data-phone="primary"
										className="whitespace-normal"
									>
										<div>
											<NavLink
												to="/mail/label/$labelId/$threadId/$messageId"
												params={{
													labelId: label.labelId,
													threadId: row.threadId,
													messageId: row.messageId,
												}}
												className={cn(inlineLink, "text-foreground")}
											>
												{row.subject ?? "(No subject)"}
											</NavLink>
											{verdict && (
												<p className="text-xs font-normal text-muted-foreground">
													{topSpamReasonSentence(verdict.reasons)}
												</p>
											)}
										</div>
									</TableCell>
									<TableCell
										data-label="Date"
										className="text-muted-foreground tabular-nums"
									>
										{formatEmailDate(row.sentDate)}
									</TableCell>
									<TableCell data-label="Label" data-phone="summary">
										<LabelChip label={label} />
									</TableCell>
									<TableCell
										data-label="Action"
										className="text-muted-foreground"
									>
										{junkMailboxIds.has(row.mailboxId) ? "Moved" : "Warned"}
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</CardTable>
		</Section>
	);
}

function ThresholdsSection({ spam }: { spam: RemitImapSpamSettings }) {
	const { thresholds } = spam;
	return (
		<Section title="Thresholds">
			{thresholds.state === "Set" ? (
				<dl className="flex flex-wrap gap-x-8 gap-y-2 text-dense">
					<div>
						<dt className="text-muted-foreground">Warn from</dt>
						<dd className="font-medium text-foreground tabular-nums">
							{formatSpamScore(thresholds.cleanBelow)}
						</dd>
					</div>
					<div>
						<dt className="text-muted-foreground">Move to Spam from</dt>
						<dd className="font-medium text-foreground tabular-nums">
							{formatSpamScore(thresholds.spamAt)}
						</dd>
					</div>
				</dl>
			) : (
				<p className="text-dense text-foreground">
					The spam service applies its own thresholds.
				</p>
			)}
			<p className="text-xs text-muted-foreground">
				Scores run from 0 to 1. The deployment sets these values, and they apply
				to mail arriving from now on. Check again in any list updates older
				mail.
			</p>
		</Section>
	);
}

const PLACEMENT_OPTIONS: {
	value: RemitImapSpamLabelPlacement;
	label: string;
}[] = [
	{ value: "WarnOnly", label: "Warn only" },
	{ value: "MoveToSpam", label: "Move to Spam" },
];

function PlacementSection({ spam }: { spam: RemitImapSpamSettings }) {
	const save = useSaveClassification();
	const [announcement, setAnnouncement] = useState("");
	const rows = [
		{
			field: "spamPlacementSpam",
			label: "Spam",
			value: spam.spamPlacement,
		},
		{
			field: "spamPlacementPhishing",
			label: "Phishing",
			value: spam.phishingPlacement,
		},
	] as const;

	return (
		<Section title="Per label">
			<div className="space-y-2">
				{rows.map((row) => (
					<div key={row.field} className="flex items-center gap-4">
						<span className="w-20 text-dense text-foreground">{row.label}</span>
						<Tabs
							value={row.value}
							onValueChange={(placement: RemitImapSpamLabelPlacement) => {
								setAnnouncement("");
								save.mutate(
									{ body: { [row.field]: placement } },
									{ onSuccess: () => setAnnouncement("Saved") },
								);
							}}
						>
							<TabsList aria-label={`${row.label} label`}>
								{PLACEMENT_OPTIONS.map((option) => (
									<TabsTrigger
										key={option.value}
										value={option.value}
										className="text-dense"
									>
										{option.label}
									</TabsTrigger>
								))}
							</TabsList>
						</Tabs>
					</div>
				))}
			</div>
			<p className="text-xs text-muted-foreground">
				Warn only keeps the message where it arrived, under the warning banner.
			</p>
			{save.isError && (
				<FailureAlert
					title="The label setting was not saved"
					error={save.error}
					reportHref={spamReportHref(
						"The label setting was not saved",
						formatErrorMessage(save.error),
					)}
					onRetry={() => save.variables && save.mutate(save.variables)}
				/>
			)}
			<p aria-live="polite" className="text-xs text-success">
				{announcement}
			</p>
		</Section>
	);
}

function SettingsSections() {
	const settings = useQuery({
		...userSettingsOperationsGetUserSettingsOptions(),
	});
	const skeleton = (
		<>
			<Section title="Thresholds">
				<Skeleton className="h-11 w-64" />
			</Section>
			<Section title="Per label">
				<Skeleton className="h-9 w-48" />
				<Skeleton className="h-9 w-48" />
			</Section>
		</>
	);
	if (settings.isPending) return skeleton;
	if (settings.isError) {
		return (
			<Section title="Thresholds">
				<SectionFailure
					title="Couldn't load the spam settings"
					error={settings.error}
					onRetry={() => void settings.refetch()}
				/>
			</Section>
		);
	}
	return (
		<>
			<ThresholdsSection spam={settings.data.spam} />
			<PlacementSection spam={settings.data.spam} />
		</>
	);
}

function SendersSection() {
	const groups = [
		{
			title: "Never in Spam",
			hint: "Their mail skips the spam check.",
			group: "neverSpam",
		},
		{
			title: "Reported",
			hint: "Their mail goes straight to Spam.",
			group: "blocked",
		},
	] as const;
	return (
		<Section title="Senders">
			<ul className="list-none divide-y divide-border rounded-md border border-border">
				{groups.map((group) => (
					<li
						key={group.title}
						className="flex items-center justify-between gap-3 px-3 py-2"
					>
						<div>
							<p className="text-dense font-medium text-foreground">
								{group.title}
							</p>
							<p className="text-xs text-muted-foreground">{group.hint}</p>
						</div>
						<NavLink
							to="/settings/senders"
							search={{ group: group.group }}
							className={cn(
								buttonVariants({ variant: "secondary" }),
								"min-h-11",
							)}
							aria-label={`Manage ${group.title}`}
						>
							Manage
						</NavLink>
					</li>
				))}
			</ul>
		</Section>
	);
}

/**
 * The Spam & phishing settings at `/settings/spam`: what Remit flagged in the
 * last 30 days, the thresholds in effect, the per-label action and the sender
 * groups. Every section loads and fails on its own.
 */
export function SpamSettingsPanel() {
	return (
		<div className="max-w-3xl space-y-8">
			<OverviewSection />
			<LatestSection />
			<SettingsSections />
			<SendersSection />
		</div>
	);
}
