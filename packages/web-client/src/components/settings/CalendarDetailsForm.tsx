/**
 * Settings › Calendars: one calendar's name and zone, and deleting it.
 *
 * Presentational. The draft starts from what the server holds and the parent
 * remounts it when that changes, so a saved rename reads back from the listing
 * rather than from what was typed. A delete always asks first: the calendar
 * goes with every event in it, and nothing on this page can tell an empty one
 * from a full one without reading all of its time.
 */
import {
	Button,
	ConfirmAction,
	FailureAlert,
	Field,
	FieldLabel,
	Input,
} from "@remit/ui";
import { Save, Trash } from "@remit/ui/icons";
import { useId, useState } from "react";
import { deleteCalendarConfirmCopy } from "../../lib/calendar-collection-copy";
import { TimeZoneSelect } from "./TimeZoneSelect";

export interface CalendarDetails {
	displayName: string;
	timezone?: string;
}

export interface CalendarDetailsFormProps {
	/** What the server holds now. */
	calendarName: string;
	/** Absent when the calendar gets its zone from somewhere else. */
	timezone?: string;
	isBusy: boolean;
	/** The server's words for the last write it turned down; empty when none. */
	problem: string;
	onSave: (details: CalendarDetails) => void;
	/** Absent when the calendar can't be deleted here. */
	onDelete?: () => void;
}

export function CalendarDetailsForm({
	calendarName,
	timezone,
	isBusy,
	problem,
	onSave,
	onDelete,
}: CalendarDetailsFormProps) {
	const [displayName, setDisplayName] = useState(calendarName);
	const [zone, setZone] = useState(timezone);
	const nameId = useId();
	const zoneId = useId();

	const trimmed = displayName.trim();
	const changed = trimmed !== calendarName || zone !== timezone;
	const copy = deleteCalendarConfirmCopy(calendarName);

	return (
		<div className="grid gap-3">
			<form
				className="space-y-3"
				onSubmit={(event) => {
					event.preventDefault();
					if (!changed || trimmed === "") return;
					onSave({ displayName: trimmed, timezone: zone });
				}}
			>
				<div className="grid gap-3 sm:grid-cols-2">
					<Field>
						<FieldLabel htmlFor={nameId}>Name</FieldLabel>
						<Input
							id={nameId}
							value={displayName}
							maxLength={140}
							disabled={isBusy}
							onChange={(event) => setDisplayName(event.target.value)}
						/>
					</Field>
					{zone !== undefined && (
						<Field>
							<FieldLabel htmlFor={zoneId}>Time zone</FieldLabel>
							<TimeZoneSelect
								id={zoneId}
								value={zone}
								disabled={isBusy}
								onChange={setZone}
							/>
						</Field>
					)}
				</div>

				{problem !== "" && (
					<FailureAlert
						title={`${calendarName} was not changed.`}
						error={problem}
					/>
				)}

				<div className="flex flex-wrap gap-2">
					<Button
						type="submit"
						variant="secondary"
						size="sm"
						disabled={isBusy || !changed || trimmed === ""}
					>
						<Save />
						Save changes
					</Button>
				</div>
			</form>

			{onDelete && (
				<ConfirmAction
					label="Delete calendar"
					icon={<Trash />}
					description={`${copy.title} ${copy.description}`}
					confirmLabel="Delete calendar"
					destructive
					pending={isBusy}
					onConfirm={onDelete}
				/>
			)}
		</div>
	);
}
