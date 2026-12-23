/**
 * Settings › Calendars: where a subscribed calendar comes from, when it was
 * last read, why it was not, and the switch that stops its refresh
 * (issue #1261).
 *
 * The address itself is not drawn. For a Google feed it is the whole
 * credential, so only its host is named.
 */
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Badge,
	Button,
	FailureAlert,
} from "@remit/ui";
import { Pause, Play, TriangleAlert } from "@remit/ui/icons";
import { useTranslation } from "react-i18next";
import { subscriptionHostOf } from "../../lib/calendar-subscription";
import { formatDatePreset } from "../../lib/format";

export interface CalendarSubscriptionStatusProps {
	calendarName: string;
	subscriptionUrl: string;
	enabled: boolean;
	fetchedAt: number;
	error: string;
	isBusy: boolean;
	/** A pause or resume the server turned down. */
	actionError: unknown;
	onSetEnabled: (enabled: boolean) => void;
}

export function CalendarSubscriptionStatus({
	calendarName,
	subscriptionUrl,
	enabled,
	fetchedAt,
	error,
	isBusy,
	actionError,
	onSetEnabled,
}: CalendarSubscriptionStatusProps) {
	const { t } = useTranslation("common", { useSuspense: false });
	return (
		<div className="mb-4 space-y-2">
			<div className="flex flex-wrap items-center gap-2">
				<Badge variant={enabled ? "success-light" : "secondary"}>
					{enabled ? "subscribed" : "paused"}
				</Badge>
				<span className="text-xs text-muted-foreground">
					Read-only, from {subscriptionHostOf(subscriptionUrl)}
					{fetchedAt > 0
						? `. Last updated ${formatDatePreset(fetchedAt, "medium")}`
						: ""}
				</span>
			</div>
			{error !== "" && (
				<Alert className="*:[svg]:text-warning">
					<TriangleAlert aria-hidden="true" />
					<AlertTitle>{calendarName} was not refreshed.</AlertTitle>
					<AlertDescription>
						<div className="wrap-anywhere">{error}</div>
					</AlertDescription>
				</Alert>
			)}
			<p className="text-dense text-muted-foreground">
				{enabled
					? `${t("subscribeCalendar.readOnly", "Its events cannot be edited here.")} ${t("subscribeCalendar.refreshes", "Changes show when you open your calendar, and while it stays open.")}`
					: "Updates are paused. The events already here stay until you resume or remove the calendar."}
			</p>
			<Button
				variant="secondary"
				size="sm"
				disabled={isBusy}
				onClick={() => onSetEnabled(!enabled)}
			>
				{enabled ? (
					<Pause className="size-3.5" />
				) : (
					<Play className="size-3.5" />
				)}
				{enabled ? "Pause updates" : "Resume updates"}
			</Button>
			{actionError !== undefined && actionError !== null && (
				<FailureAlert
					title={`Updates for ${calendarName} were not changed.`}
					error={actionError}
				/>
			)}
		</div>
	);
}
