import { CalendarSenderField, formatErrorMessage } from "@remit/ui";
import { useState } from "react";
import { useCalendarSenders } from "../../hooks/calendar";
import { calendarEventReportHref } from "../../lib/calendar-report";

/** Settings, Calendars, Invitations: the account invitations go out from by default. */
export function CalendarDefaultSenderCard() {
	const { senders, defaultSenderId, setDefaultSender } = useCalendarSenders();
	const [problem, setProblem] = useState("");
	if (senders.length === 0) return null;
	return (
		<section
			aria-labelledby="calendar-default-sender"
			className="space-y-2 rounded-md border border-border bg-card p-4"
		>
			<h2 id="calendar-default-sender" className="text-dense font-semibold">
				Invitations: default sender
			</h2>
			<p className="text-dense text-muted-foreground">
				Invitations, updates and cancellations go out from this account unless
				you pick another on the event.
			</p>
			<CalendarSenderField
				label="Default sender"
				senders={senders}
				value={defaultSenderId ?? ""}
				onChange={(accountId) => {
					setProblem("");
					void setDefaultSender(accountId).catch((error: unknown) =>
						setProblem(formatErrorMessage(error)),
					);
				}}
			/>
			{problem !== "" && (
				<p role="alert" className="text-dense text-destructive">
					Couldn't save the default sender: {problem}{" "}
					<a
						href={calendarEventReportHref(problem)}
						target="_blank"
						rel="noreferrer"
						className="font-medium text-primary hover:underline"
					>
						Report an issue
					</a>
				</p>
			)}
		</section>
	);
}
