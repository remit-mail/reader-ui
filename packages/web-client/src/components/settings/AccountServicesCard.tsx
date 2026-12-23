import {
	type AccountService,
	type AccountServiceIntent,
	AccountServiceToggles,
	FailureAlert,
} from "@remit/ui";
import type { ReactNode } from "react";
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
	notes?: Partial<Record<AccountService, string>>;
	disabled: boolean;
	refusal: AccountServiceRefusal | null;
	calendarActions?: ReactNode;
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
	notes,
	disabled,
	refusal,
	calendarActions,
	onRequestChange,
}: AccountServicesCardProps) {
	return (
		<section className="space-y-2 rounded-md border border-border bg-card px-3 py-3">
			<AccountServiceToggles
				providerName={providerName}
				offered={offered}
				enabled={enabled}
				consented={consented}
				notes={notes}
				disabled={disabled}
				calendarActions={calendarActions}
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
