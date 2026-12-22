import { formatErrorMessage } from "@remit/ui";
import { CircleAlert } from "@remit/ui/icons";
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
	const message = formatErrorMessage(error);
	return (
		<div
			role="alert"
			className={
				compact
					? "flex flex-col gap-2 rounded-md border border-destructive/40 tint [--c:var(--fabric-bad)] p-3 text-dense text-foreground"
					: "flex h-full flex-col items-center justify-center gap-3 p-8 text-center"
			}
		>
			{!compact && (
				<CircleAlert className="size-8 text-destructive" aria-hidden="true" />
			)}
			<div>
				<p className="font-medium text-destructive">{title}</p>
				<p className="mt-1 break-words text-dense text-muted-foreground">
					{message}
				</p>
			</div>
			<div className="flex items-center gap-3">
				<button
					type="button"
					onClick={onRetry}
					className="inline-flex items-center rounded-md border border-border bg-background px-3 py-1.5 text-dense font-medium hover:bg-muted"
				>
					Retry
				</button>
				<a
					href={calendarEventReportHref(`${title}: ${message}`)}
					target="_blank"
					rel="noreferrer"
					className="text-dense font-medium text-primary hover:underline"
				>
					Report an issue
				</a>
			</div>
		</div>
	);
}
