import {
	type AccountService,
	type AccountServiceIntent,
	AccountServiceToggles,
	FailureAlert,
} from "@remit/ui";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";

export interface AccountServiceRefusal {
	service: AccountService;
	intent: AccountServiceIntent;
	message: string;
}

export interface AccountServicesCardProps {
	providerName: string;
	offered: AccountService[];
	enabled: AccountService[];
	consented: AccountService[];
	disabled: boolean;
	refusal: AccountServiceRefusal | null;
	onRequestChange: (
		service: AccountService,
		intent: AccountServiceIntent,
	) => void;
}

const refusalTitle = (refusal: AccountServiceRefusal): string =>
	`Couldn't turn ${refusal.service.toLowerCase()} ${refusal.intent}`;

const reportHref = (refusal: AccountServiceRefusal): string =>
	buildGitHubIssueUrl(
		buildBugReportContext({
			title: `Bug: ${refusalTitle(refusal)}`,
			errorMessage: `${refusalTitle(refusal)} — ${refusal.message}`,
		}),
	);

export function AccountServicesCard({
	providerName,
	offered,
	enabled,
	consented,
	disabled,
	refusal,
	onRequestChange,
}: AccountServicesCardProps) {
	if (offered.length < 2) return null;

	return (
		<section className="space-y-2 rounded-md border border-border bg-card px-3 py-3">
			<AccountServiceToggles
				providerName={providerName}
				offered={offered}
				enabled={enabled}
				consented={consented}
				disabled={disabled}
				onRequestChange={onRequestChange}
			/>
			{refusal && (
				<FailureAlert
					title={refusalTitle(refusal)}
					error={refusal.message}
					reportHref={reportHref(refusal)}
				/>
			)}
		</section>
	);
}
