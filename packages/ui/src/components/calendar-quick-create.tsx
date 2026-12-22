import type { PointerEvent, Ref } from "react";
import { GripHorizontal, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import { type GuestEntry, invalidGuest } from "../lib/guest-list.js";
import {
	type CalendarFailure,
	CalendarFailureBlock,
} from "./calendar-event-popup.js";
import {
	CalendarGuestsField,
	type GuestSuggestion,
} from "./calendar-guests.js";
import type { CalendarTaskFields } from "./calendar-task-popup.js";
import type { CalendarDescriptor, CalendarSlotPick } from "./calendar-types.js";

export interface QuickCreateFields {
	title: string;
	range: CalendarSlotPick;
	location: string;
	calendarId: string;
	guests: GuestEntry[];
}

/** A new task: a due date with an optional time, in a task list. */
export interface QuickTaskFields extends CalendarTaskFields {
	calendarId: string;
}

/** What the card is making: an event over the range, or a task due on its day. */
export type QuickCreateMode = "event" | "task";

export interface CalendarQuickCreateCardProps {
	headingId: string;
	mode: QuickCreateMode;
	onMode: (mode: QuickCreateMode) => void;
	fields: QuickCreateFields;
	taskFields: QuickTaskFields;
	onTaskChange: (fields: QuickTaskFields) => void;
	/** Only the calendars that accept writes. */
	calendars: readonly CalendarDescriptor[];
	/** The lists a task can go into. */
	taskLists: readonly CalendarDescriptor[];
	guestSuggestions: readonly GuestSuggestion[];
	onGuestQuery: (query: string) => void;
	onChange: (fields: QuickCreateFields) => void;
	onSave: () => void;
	onMoreOptions: () => void;
	onClose: () => void;
	saving?: boolean;
	/** Why the draft cannot be saved yet, said in the form. */
	problem?: string;
	failure?: CalendarFailure;
	failureRef?: Ref<HTMLDivElement>;
	titleRef?: Ref<HTMLInputElement>;
	/** Where the calendar settings live, for when no calendar accepts writes. */
	settingsHref: string;
	/** The header drag, from the popover around the card. */
	dragHandle?: { onPointerDown: (event: PointerEvent<HTMLElement>) => void };
	/** A bottom sheet on a phone: thumb-sized controls, no drag header. */
	touch?: boolean;
}

const field =
	"h-9 rounded-md border border-border bg-muted px-2 text-dense text-foreground outline-none focus-visible:border-input focus-visible:ring-2 focus-visible:ring-ring/30";

const withRange = (
	fields: QuickCreateFields,
	patch: Partial<CalendarSlotPick>,
): QuickCreateFields => {
	const range = { ...fields.range, ...patch };
	if (patch.date !== undefined && !range.allDay) range.endDate = patch.date;
	if (patch.date !== undefined && range.allDay && range.endDate < patch.date)
		range.endDate = patch.date;
	return { ...fields, range };
};

/** Google Calendar's small create popup: title, when, where, which calendar. */
export function CalendarQuickCreateCard({
	headingId,
	mode,
	onMode,
	fields,
	taskFields,
	onTaskChange,
	calendars,
	taskLists,
	guestSuggestions,
	onGuestQuery,
	onChange,
	onSave,
	onMoreOptions,
	onClose,
	saving = false,
	problem = "",
	failure,
	failureRef,
	titleRef,
	settingsHref,
	dragHandle,
	touch = false,
}: CalendarQuickCreateCardProps) {
	const isTask = mode === "task";
	const lists = isTask ? taskLists : calendars;
	const noWritable = lists.length === 0;
	const blocked = !isTask && invalidGuest(fields.guests) !== undefined;
	const control = cn(field, touch && "h-11");
	const title = isTask ? taskFields.title : fields.title;
	const setTitle = (next: string) =>
		isTask
			? onTaskChange({ ...taskFields, title: next })
			: onChange({ ...fields, title: next });
	return (
		<form
			className="relative flex flex-col"
			onSubmit={(event) => {
				event.preventDefault();
				if (!noWritable && !saving && !blocked) onSave();
			}}
		>
			<div
				onPointerDown={dragHandle?.onPointerDown}
				className={cn(
					"flex items-center justify-between rounded-t-xl bg-muted px-2 py-1",
					dragHandle && "cursor-grab",
				)}
			>
				<GripHorizontal className="size-4 text-faint" aria-hidden="true" />
				<h2 id={headingId} className="sr-only">
					{isTask ? "New task" : "New event"}
				</h2>
			</div>
			<div className="flex flex-col gap-3 p-4">
				<input
					ref={titleRef}
					aria-label="Title"
					placeholder="Add title"
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					className={cn(
						"border-b-2 border-border bg-transparent pb-1 text-xl text-foreground outline-none placeholder:text-faint focus:border-primary",
					)}
				/>
				<fieldset className="flex gap-1 self-start rounded-md bg-muted p-0.5 text-dense">
					<legend className="sr-only">Kind</legend>
					{(["event", "task"] as const).map((kind) => (
						<label
							key={kind}
							className={cn(
								"cursor-pointer rounded-md px-3 py-1 font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
								mode === kind
									? "bg-card text-foreground shadow-sm"
									: "text-muted-foreground",
								touch && "min-h-11",
							)}
						>
							<input
								type="radio"
								name={`${headingId}-kind`}
								value={kind}
								checked={mode === kind}
								onChange={() => onMode(kind)}
								className="sr-only"
							/>
							{kind === "event" ? "Event" : "Task"}
						</label>
					))}
				</fieldset>
				{isTask ? (
					<div className="flex flex-wrap items-center gap-2 text-dense">
						<span className="text-muted-foreground">Due</span>
						<input
							type="date"
							aria-label="Due date"
							value={taskFields.dueDate}
							onChange={(event) =>
								event.target.value !== "" &&
								onTaskChange({ ...taskFields, dueDate: event.target.value })
							}
							className={control}
						/>
						{taskFields.dueTime === "" ? (
							<button
								type="button"
								onClick={() =>
									onTaskChange({ ...taskFields, dueTime: "09:00" })
								}
								className="rounded-md px-2 font-medium text-primary hover:tint [--c:var(--fabric-primary)]"
							>
								Add time
							</button>
						) : (
							<input
								type="time"
								aria-label="Due time"
								step={900}
								value={taskFields.dueTime}
								onChange={(event) =>
									onTaskChange({ ...taskFields, dueTime: event.target.value })
								}
								className={control}
							/>
						)}
					</div>
				) : (
					<div className="flex flex-wrap items-center gap-2 text-dense">
						<input
							type="date"
							aria-label="Date"
							value={fields.range.date}
							onChange={(event) =>
								event.target.value !== "" &&
								onChange(withRange(fields, { date: event.target.value }))
							}
							className={control}
						/>
						{fields.range.allDay ? (
							<span className="text-muted-foreground">All day</span>
						) : (
							<>
								<input
									type="time"
									aria-label="Start time"
									step={900}
									value={fields.range.startTime}
									onChange={(event) =>
										event.target.value !== "" &&
										onChange(
											withRange(fields, { startTime: event.target.value }),
										)
									}
									className={control}
								/>
								<span aria-hidden="true">–</span>
								<input
									type="time"
									aria-label="End time"
									step={900}
									value={fields.range.endTime}
									onChange={(event) =>
										event.target.value !== "" &&
										onChange(withRange(fields, { endTime: event.target.value }))
									}
									className={control}
								/>
							</>
						)}
					</div>
				)}
				{!isTask && (
					<CalendarGuestsField
						value={fields.guests}
						onChange={(guests) => onChange({ ...fields, guests })}
						suggestions={guestSuggestions}
						onQuery={onGuestQuery}
						touch={touch}
					/>
				)}
				{isTask ? (
					<textarea
						aria-label="Description"
						placeholder="Add description"
						rows={2}
						value={taskFields.description}
						onChange={(event) =>
							onTaskChange({ ...taskFields, description: event.target.value })
						}
						className="w-full rounded-md border border-border bg-muted px-2 py-1 text-dense text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
					/>
				) : (
					<input
						aria-label="Location"
						placeholder="Add location"
						value={fields.location}
						onChange={(event) =>
							onChange({ ...fields, location: event.target.value })
						}
						className={control}
					/>
				)}
				{noWritable ? (
					<p
						role="status"
						tabIndex={-1}
						className="text-dense text-muted-foreground"
					>
						None of your calendars accepts new events.{" "}
						<a
							href={settingsHref}
							className="font-medium text-primary hover:underline"
						>
							Calendar settings
						</a>
					</p>
				) : (
					<select
						aria-label={isTask ? "Task list" : "Calendar"}
						value={isTask ? taskFields.calendarId : fields.calendarId}
						onChange={(event) =>
							isTask
								? onTaskChange({
										...taskFields,
										calendarId: event.target.value,
									})
								: onChange({ ...fields, calendarId: event.target.value })
						}
						className={control}
					>
						{lists.map((calendar) => (
							<option key={calendar.id} value={calendar.id}>
								{calendar.name}
							</option>
						))}
					</select>
				)}
				{problem !== "" && (
					<p className="text-dense text-destructive" role="status">
						{problem}
					</p>
				)}
				{failure && (
					<CalendarFailureBlock failure={failure} focusRef={failureRef} />
				)}
			</div>
			<div className="flex items-center justify-between px-4 pb-4">
				{isTask ? (
					<span />
				) : (
					<button
						type="button"
						onClick={onMoreOptions}
						className={cn(
							"rounded-md px-3 text-dense font-medium text-primary outline-none hover:tint [--c:var(--fabric-primary)] focus-visible:ring-2 focus-visible:ring-ring",
							touch ? "min-h-11" : "h-9",
						)}
					>
						More options
					</button>
				)}
				<button
					type="submit"
					disabled={noWritable || saving || blocked}
					className={cn(
						"rounded-md bg-primary px-5 text-dense font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
						touch ? "min-h-11" : "h-9",
					)}
				>
					{saving ? "Saving…" : "Save"}
				</button>
			</div>
			<button
				type="button"
				aria-label="Close"
				onClick={onClose}
				className={cn(
					"absolute top-0 right-1 flex items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
					touch ? "size-11" : "size-8",
				)}
			>
				<X className="size-4" />
			</button>
		</form>
	);
}
