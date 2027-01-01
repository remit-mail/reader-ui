/**
 * Settings › Calendars: where a calendar from elsewhere comes from, when it was
 * last read, why it was not, and its on and off switch (issue #1261).
 *
 * The address of a feed is not drawn. For some providers it is the whole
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

export type CalendarOrigin =
	| { kind: "Address"; url: string }
	| {
			kind: "Account";
			/** Absent until the accounts are read. */
			email?: string;
			readOnly: boolean;
			/** The account's calendar is off, so none of its calendars shows. */
			isAccountOff: boolean;
	  };

export interface CalendarSubscriptionStatusProps {
	calendarName: string;
	origin: CalendarOrigin;
	enabled: boolean;
	/** `0` when it never was. */
	readAt: number;
	error: string;
	isBusy: boolean;
	/** Turning it on or off, when the server turned that down. */
	actionError: unknown;
	onSetEnabled: (enabled: boolean) => void;
}

interface Words {
	state: string;
	/** Where it comes from, and what its time says. */
	from: string;
	read: string;
	note: string;
	action: string;
	failure: string;
}

/** Off, a feed keeps showing its events and a connected calendar hides them. */
function useWords(
	origin: CalendarOrigin,
	calendarName: string,
	enabled: boolean,
): Words {
	const { t } = useTranslation("common", { useSuspense: false });
	if (origin.kind === "Address")
		return {
			state: enabled ? "subscribed" : "paused",
			from: `Read-only, from ${subscriptionHostOf(origin.url)}`,
			read: "Last updated",
			note: enabled
				? `${t("subscribeCalendar.readOnly", "Its events cannot be edited here.")} ${t("subscribeCalendar.refreshes", "Changes show when you open your calendar, and while it stays open.")}`
				: "Updates are paused. The events already here stay until you resume or remove the calendar.",
			action: enabled ? "Pause updates" : "Resume updates",
			failure: `Updates for ${calendarName} were not changed.`,
		};
	const readOnly = origin.readOnly
		? "You can look at its events, but not change them."
		: "";
	const hidden = origin.isAccountOff
		? "Its events don't show in Remit, because the calendar of this account is off. You can turn that on in Accounts."
		: "Its events don't show in Remit.";
	return {
		state: enabled ? "on" : "off",
		from: origin.email ? `From ${origin.email}` : "",
		read: "Last checked",
		note: enabled ? readOnly : hidden,
		action: enabled ? "Turn off" : "Turn on",
		failure: `${calendarName} was not turned ${enabled ? "off" : "on"}.`,
	};
}

export function CalendarSubscriptionStatus({
	calendarName,
	origin,
	enabled,
	readAt,
	error,
	isBusy,
	actionError,
	onSetEnabled,
}: CalendarSubscriptionStatusProps) {
	const isAccountOff = origin.kind === "Account" && origin.isAccountOff;
	const isOn = enabled && !isAccountOff;
	const words = useWords(origin, calendarName, isOn);
	const read =
		readAt > 0 && `${words.read} ${formatDatePreset(readAt, "medium")}`;
	return (
		<div className="mb-4 space-y-2">
			<div className="flex flex-wrap items-center gap-2">
				<Badge variant={isOn ? "success-light" : "secondary"}>
					{words.state}
				</Badge>
				<span className="text-xs text-muted-foreground wrap-anywhere">
					{[words.from, read].filter(Boolean).join(". ")}
				</span>
			</div>
			{isOn && error !== "" && (
				<Alert className="*:[svg]:text-warning">
					<TriangleAlert aria-hidden="true" />
					<AlertTitle>{calendarName} was not refreshed.</AlertTitle>
					<AlertDescription>
						<div className="wrap-anywhere">{error}</div>
					</AlertDescription>
				</Alert>
			)}
			{words.note !== "" && (
				<p className="text-dense text-muted-foreground">{words.note}</p>
			)}
			{!isAccountOff && (
				<Button
					variant="secondary"
					size="sm"
					className="min-h-11 desktop:min-h-7"
					disabled={isBusy}
					onClick={() => onSetEnabled(!enabled)}
				>
					{enabled ? (
						<Pause className="size-3.5" />
					) : (
						<Play className="size-3.5" />
					)}
					{words.action}
				</Button>
			)}
			{actionError !== undefined && actionError !== null && (
				<FailureAlert title={words.failure} error={actionError} />
			)}
		</div>
	);
}
