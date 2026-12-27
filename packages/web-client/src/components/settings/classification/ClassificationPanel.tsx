import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapClassificationPreset,
	RemitImapClassificationSettings,
	RemitImapClassificationUnrunnable,
	RemitImapClassificationUsage,
	RemitImapUserSettingsResponse,
} from "@remit/api-http-client/types.gen.ts";
import { ClassificationUnrunnableReason } from "@remit/domain-enums";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Badge,
	Button,
	Skeleton,
	Switch,
} from "@remit/ui";
import { TriangleAlert } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import {
	useClassificationSettings,
	useSaveClassification,
} from "../../../hooks/useClassificationSettings";
import { isCapped, resetTime, usageCost } from "../../../lib/classification";
import { ClassificationFailureAlert } from "./ClassificationFailureAlert";
import { DailyLimitCard } from "./DailyLimitCard";
import { ProviderCard } from "./ProviderCard";
import { useOpenRouter } from "./useOpenRouter";

const LOAD_FAILED = "Mail classification settings did not load";

const UNRUNNABLE_PIECE: Record<
	RemitImapClassificationUnrunnable["reason"],
	string
> = {
	[ClassificationUnrunnableReason.NoBaseUrl]: "a base URL",
	[ClassificationUnrunnableReason.NoApiKey]: "an API key",
};

const switchNote = (settings: RemitImapClassificationSettings): string => {
	if (settings.state === "NotConfigured") {
		return "Set up a provider below first. Until then, built-in rules label your mail.";
	}
	if (settings.state === "Unrunnable") {
		return "The provider cannot run yet. Built-in rules label your mail.";
	}
	return settings.enabled
		? "New mail goes to the model. A failed call falls back to built-in rules."
		: "Provider saved. Built-in rules label your mail until you switch this on.";
};

function UnrunnableNotice({
	settings,
}: {
	settings: RemitImapClassificationUnrunnable;
}) {
	return (
		<Alert className="*:[svg]:text-warning">
			<TriangleAlert aria-hidden="true" />
			<AlertTitle>
				Classification cannot run without {UNRUNNABLE_PIECE[settings.reason]}
			</AlertTitle>
			<AlertDescription>
				Add {UNRUNNABLE_PIECE[settings.reason]} below and save. Until then,
				built-in rules label your mail.
			</AlertDescription>
		</Alert>
	);
}

type NameOf = (accountId: string) => string;

const namesOf =
	(accounts: readonly RemitImapAccountResponse[]): NameOf =>
	(accountId) => {
		const account = accounts.find((entry) => entry.accountId === accountId);
		return account?.displayName?.trim() || account?.email || accountId;
	};

/** The mail of some sign-ins goes nowhere until their person says yes. */
const isHeldBack = (account: RemitImapAccountResponse): boolean =>
	account.signIn?.outsideClassification === "NotAsked" ||
	account.signIn?.outsideClassification === "Refused";

function StatusBadge({ on, capped }: { on: boolean; capped: boolean }) {
	if (!on) {
		return <Badge variant="secondary">off</Badge>;
	}
	if (capped) {
		return <Badge variant="warning-light">cap reached</Badge>;
	}
	return <Badge variant="success-light">on</Badge>;
}

function UsageRows({
	usage: rows,
	preset,
	accounts,
}: {
	usage: RemitImapClassificationUsage[];
	preset: RemitImapClassificationPreset | undefined;
	accounts: RemitImapAccountResponse[];
}) {
	const nameOf = namesOf(accounts);
	const heldBack = accounts.filter(isHeldBack);
	const signInNameOf = (accountId: string) =>
		heldBack.find((account) => account.accountId === accountId)?.signIn?.name;
	return (
		<dl className="space-y-2">
			{rows.map((usage) => (
				<div
					key={usage.accountId}
					className="flex flex-wrap items-baseline justify-between gap-x-3"
				>
					<dt className="min-w-0 truncate text-dense text-foreground">
						{nameOf(usage.accountId)}
					</dt>
					{preset && signInNameOf(usage.accountId) ? (
						<dd className="text-xs text-muted-foreground">
							Not sent to {preset.label}. {signInNameOf(usage.accountId)} mail
							needs your yes first.
						</dd>
					) : (
						<dd className="text-right text-dense text-muted-foreground">
							<span className="text-foreground">
								{usage.calls} / {usage.dailyLimit} calls
							</span>{" "}
							<span className="text-xs">
								{usageCost(usage, preset)}
								{isCapped(usage) && (
									<span className="text-warning"> · limit reached</span>
								)}
							</span>
						</dd>
					)}
				</div>
			))}
		</dl>
	);
}

function CapBanner({
	first,
	capped,
	nameOf,
	onRaiseLimit,
}: {
	first: RemitImapClassificationUsage;
	capped: RemitImapClassificationUsage[];
	nameOf: NameOf;
	onRaiseLimit: () => void;
}) {
	const names = new Intl.ListFormat("en", { type: "conjunction" }).format(
		capped.map((usage) => nameOf(usage.accountId)),
	);
	return (
		<Alert className="*:[svg]:text-warning">
			<TriangleAlert aria-hidden="true" />
			<AlertTitle>
				{names} reached the daily limit of {first.dailyLimit} calls
			</AlertTitle>
			<AlertDescription>
				<div>
					{capped.length === 1 ? "Its" : "Their"} new mail uses built-in rules
					until {resetTime(first.resetsAt)}.
				</div>
				<Button
					size="sm"
					variant="secondary"
					className="mt-2"
					onClick={onRaiseLimit}
				>
					Raise the limit
				</Button>
			</AlertDescription>
		</Alert>
	);
}

function StatusCard({
	settings,
	presets,
	accounts,
	quiet,
	onRaiseLimit,
}: {
	settings: RemitImapClassificationSettings;
	presets: RemitImapClassificationPreset[];
	accounts: RemitImapAccountResponse[];
	/** Another notice goes first: there is never more than one. */
	quiet: boolean;
	onRaiseLimit: () => void;
}) {
	const toggle = useSaveClassification();
	const [refusal, setRefusal] = useState<unknown>(null);
	const ids = useId();
	const configured = settings.state === "Configured";
	const on = configured && settings.enabled;
	const unavailable = !configured || toggle.isPending;
	const capped = on ? settings.usage.filter(isCapped) : [];
	const [firstCapped] = capped;

	const flip = () => {
		setRefusal(null);
		toggle.mutate(
			{ body: { classificationEnabled: !on } },
			{ onError: setRefusal },
		);
	};

	return (
		<section aria-labelledby={`${ids}-title`} className="space-y-3">
			<h2
				id={`${ids}-title`}
				className="text-xs font-semibold uppercase tracking-wider text-faint"
			>
				Status
			</h2>
			<div className="flex min-h-11 items-center gap-3">
				<span className="flex min-w-0 flex-1 flex-col">
					<span id={`${ids}-label`} className="text-dense text-foreground">
						Use the model
					</span>
					<span id={`${ids}-note`} className="text-xs text-faint">
						{switchNote(settings)}
					</span>
				</span>
				<StatusBadge on={on} capped={firstCapped !== undefined} />
				<Switch
					checked={on}
					aria-labelledby={`${ids}-label`}
					aria-describedby={`${ids}-note`}
					readOnly={unavailable}
					aria-disabled={unavailable}
					className="aria-disabled:opacity-50"
					aria-busy={toggle.isPending}
					onCheckedChange={flip}
				/>
			</div>
			{settings.state === "Unrunnable" && !quiet && (
				<UnrunnableNotice settings={settings} />
			)}
			{firstCapped && !quiet && (
				<CapBanner
					first={firstCapped}
					capped={capped}
					nameOf={namesOf(accounts)}
					onRaiseLimit={onRaiseLimit}
				/>
			)}
			{configured && (
				<UsageRows
					usage={settings.usage}
					preset={presets.find(
						(preset) => preset.presetId === settings.presetId,
					)}
					accounts={accounts}
				/>
			)}
			{refusal !== null && (
				<ClassificationFailureAlert
					failure={{
						title: on
							? "Classification was not switched off"
							: "Classification was not switched on",
						error: refusal,
					}}
				/>
			)}
		</section>
	);
}

function LoadingSkeleton() {
	return (
		<Skeleton
			className="h-48"
			aria-busy="true"
			aria-label="Loading mail classification settings"
		/>
	);
}

function LoadedPanel({
	settings: { classification, classificationPresets },
	accounts,
}: {
	settings: RemitImapUserSettingsResponse;
	accounts: RemitImapAccountResponse[];
}) {
	const openRouter = useOpenRouter();
	const limitRef = useRef<HTMLInputElement>(null);

	const raiseLimit = () => {
		const input = limitRef.current;
		if (!input) return;
		input.focus();
		input.select();
		input.scrollIntoView({ block: "center" });
	};

	return (
		<div className="space-y-8">
			<StatusCard
				settings={classification}
				presets={classificationPresets}
				accounts={accounts}
				quiet={openRouter.notice !== null}
				onRaiseLimit={raiseLimit}
			/>
			<ProviderCard
				key={classification.state}
				presets={classificationPresets}
				settings={classification}
				openRouter={openRouter}
			/>
			{classification.state === "Configured" && (
				<DailyLimitCard settings={classification} inputRef={limitRef} />
			)}
		</div>
	);
}

export function ClassificationPanel() {
	const query = useClassificationSettings();
	const config = useQuery({
		...configOperationsGetConfigOptions(),
		staleTime: Infinity,
	});

	if (query.isPending) return <LoadingSkeleton />;

	if (query.isError) {
		return (
			<ClassificationFailureAlert
				failure={{ title: LOAD_FAILED, error: query.error }}
				onRetry={() => void query.refetch()}
			/>
		);
	}

	if (config.isPending) return <LoadingSkeleton />;

	if (config.isLoadingError) {
		return (
			<ClassificationFailureAlert
				failure={{ title: LOAD_FAILED, error: config.error }}
				onRetry={() => void config.refetch()}
			/>
		);
	}

	return <LoadedPanel settings={query.data} accounts={config.data.accounts} />;
}
