import type { PointerEvent, ReactNode, Ref } from "react";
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
import { CalendarPicker } from "./event-editor.js";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs.js";
import { Textarea } from "./ui/textarea.js";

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
	guestSuggestionsPending?: boolean;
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
	/** The way to the calendar settings, for when no calendar accepts writes. */
	settingsLink: ReactNode;
	/** The header drag, from the popover around the card. */
	dragHandle?: { onPointerDown: (event: PointerEvent<HTMLElement>) => void };
	/** A bottom sheet on a phone: thumb-sized controls, no drag header, and guests and the location only under More options. */
	touch?: boolean;
}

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
	guestSuggestionsPending,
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
	settingsLink,
	dragHandle,
	touch = false,
}: CalendarQuickCreateCardProps) {
	const isTask = mode === "task";
	const lists = isTask ? taskLists : calendars;
	const noWritable = lists.length === 0;
	const blocked = !isTask && invalidGuest(fields.guests) !== undefined;
	const control = touch ? "h-11" : "";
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
			<h2 id={headingId} className="sr-only">
				{isTask ? "New task" : "New event"}
			</h2>
			{!touch && (
				<div
					onPointerDown={dragHandle?.onPointerDown}
					className={cn(
						"flex items-center justify-between rounded-t-xl bg-muted px-2 py-1",
						dragHandle && "cursor-grab",
					)}
				>
					<GripHorizontal className="size-4 text-faint" aria-hidden="true" />
				</div>
			)}
			<div className={cn("flex flex-col gap-3 p-4", touch && "pt-1")}>
				<Input
					ref={titleRef}
					aria-label="Title"
					placeholder="Add title"
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					// Beside the title is Close.
					className={touch ? "h-11 w-[calc(100%-2.5rem)]" : ""}
				/>
				<Tabs value={mode} onValueChange={onMode}>
					<TabsList aria-label="Kind">
						<TabsTrigger value="event">Event</TabsTrigger>
						<TabsTrigger value="task">Task</TabsTrigger>
					</TabsList>
				</Tabs>
				{isTask ? (
					<div className="flex flex-wrap items-center gap-2 text-dense">
						<span className="text-muted-foreground">Due</span>
						<Input
							type="date"
							aria-label="Due date"
							value={taskFields.dueDate}
							onChange={(event) =>
								event.target.value !== "" &&
								onTaskChange({ ...taskFields, dueDate: event.target.value })
							}
							className={cn("w-auto", control)}
						/>
						{taskFields.dueTime === "" ? (
							<Button
								variant="link"
								onClick={() =>
									onTaskChange({ ...taskFields, dueTime: "09:00" })
								}
								className={control}
							>
								Add time
							</Button>
						) : (
							<Input
								type="time"
								aria-label="Due time"
								step={900}
								value={taskFields.dueTime}
								onChange={(event) =>
									onTaskChange({ ...taskFields, dueTime: event.target.value })
								}
								className={cn("w-auto", control)}
							/>
						)}
					</div>
				) : (
					<div className="flex flex-wrap items-center gap-2 text-dense">
						<Input
							type="date"
							aria-label="Date"
							value={fields.range.date}
							onChange={(event) =>
								event.target.value !== "" &&
								onChange(withRange(fields, { date: event.target.value }))
							}
							className={cn("w-auto", control)}
						/>
						{fields.range.allDay ? (
							<span className="text-muted-foreground">All day</span>
						) : (
							<>
								<Input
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
									className={cn("w-auto", control)}
								/>
								<span aria-hidden="true">–</span>
								<Input
									type="time"
									aria-label="End time"
									step={900}
									value={fields.range.endTime}
									onChange={(event) =>
										event.target.value !== "" &&
										onChange(withRange(fields, { endTime: event.target.value }))
									}
									className={cn("w-auto", control)}
								/>
							</>
						)}
					</div>
				)}
				{!isTask && !touch && (
					<CalendarGuestsField
						value={fields.guests}
						onChange={(guests) => onChange({ ...fields, guests })}
						suggestions={guestSuggestions}
						pending={guestSuggestionsPending}
						onQuery={onGuestQuery}
					/>
				)}
				{isTask ? (
					<Textarea
						aria-label="Description"
						placeholder="Add description"
						rows={2}
						value={taskFields.description}
						onChange={(event) =>
							onTaskChange({ ...taskFields, description: event.target.value })
						}
					/>
				) : touch ? null : (
					<Input
						aria-label="Location"
						placeholder="Add location"
						value={fields.location}
						onChange={(event) =>
							onChange({ ...fields, location: event.target.value })
						}
					/>
				)}
				{noWritable ? (
					<p
						role="status"
						tabIndex={-1}
						className="text-dense text-muted-foreground"
					>
						None of your calendars accepts new events. {settingsLink}
					</p>
				) : (
					<CalendarPicker
						label={isTask ? "Task list" : "Calendar"}
						calendars={lists}
						value={isTask ? taskFields.calendarId : fields.calendarId}
						onChange={(calendarId) =>
							isTask
								? onTaskChange({ ...taskFields, calendarId })
								: onChange({ ...fields, calendarId })
						}
						touch={touch}
					/>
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
					<Button
						variant="ghost"
						size="lg"
						onClick={onMoreOptions}
						className={cn("text-primary", control)}
					>
						More options
					</Button>
				)}
				<Button
					size="lg"
					type="submit"
					disabled={noWritable || saving || blocked}
					className={control}
				>
					{saving ? "Saving…" : "Save"}
				</Button>
			</div>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Close"
				onClick={onClose}
				className={cn(
					"absolute top-0 right-1 text-muted-foreground hover:bg-card",
					touch && "top-1 size-11",
				)}
			>
				<X className="size-4" />
			</Button>
		</form>
	);
}
