import { FailureAlert, formatErrorMessage } from "@remit/ui";
import { calendarEventReportHref } from "../../lib/calendar-report";

export interface CalendarLoadFailedProps {
	title: string;
	error: unknown;
	onRetry: () => void;
	compact?: boolean;
}

/** A read that failed, said where it was asked for, with Retry and a prefilled report. */
export function CalendarLoadFailed({
	title,
	error,
	onRetry,
	compact = false,
}: CalendarLoadFailedProps) {
	return (
		<FailureAlert
			className={compact ? undefined : "m-4 w-auto max-w-3xl"}
			title={title}
			error={error}
			onRetry={onRetry}
			reportHref={calendarEventReportHref(
				`${title}: ${formatErrorMessage(error)}`,
			)}
		/>
	);
}
