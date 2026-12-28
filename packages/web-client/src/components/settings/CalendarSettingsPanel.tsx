/**
 * One calendar on the settings page, wired to the server: its name and, where
 * the server takes them, its zone, deleting it and its subscription address.
 */
import { type ReactNode, useState } from "react";
import {
	type CalendarCollectionOutcome,
	useCalendarCollectionWrites,
} from "../../hooks/calendar/useCalendarCollectionWrites";
import { CalendarDetailsForm } from "./CalendarDetailsForm";
import { CalendarCard } from "./CalendarFeedCard";
import { CalendarFeedPanel } from "./CalendarFeedPanel";

export interface CalendarSettingsPanelProps {
	calendarId: string;
	calendarName: string;
	timezone: string;
	/**
	 * A calendar of a connected account. Its zone comes from its provider, it goes
	 * with its account, and it is shared at its provider.
	 */
	isConnected: boolean;
	/** Where a calendar from elsewhere comes from, drawn above its details. */
	origin?: ReactNode;
}

export function CalendarSettingsPanel({
	calendarId,
	calendarName,
	timezone,
	isConnected,
	origin,
}: CalendarSettingsPanelProps) {
	const { updateCalendar, deleteCalendar, isWriting } =
		useCalendarCollectionWrites();
	const [problem, setProblem] = useState("");

	const settle = (outcome: CalendarCollectionOutcome) =>
		setProblem(outcome.kind === "refused" ? outcome.message : "");

	const details = (
		<>
			{origin}
			<CalendarDetailsForm
				key={`${calendarName}\u0000${timezone}`}
				calendarName={calendarName}
				timezone={isConnected ? undefined : timezone}
				isBusy={isWriting}
				problem={problem}
				onSave={(details) => {
					setProblem("");
					void updateCalendar(calendarId, details).then(settle);
				}}
				onDelete={
					isConnected
						? undefined
						: () => {
								setProblem("");
								void deleteCalendar(calendarId).then(settle);
							}
				}
			/>
		</>
	);

	if (isConnected)
		return <CalendarCard calendarName={calendarName}>{details}</CalendarCard>;

	return (
		<CalendarFeedPanel
			calendarId={calendarId}
			calendarName={calendarName}
			details={details}
		/>
	);
}
