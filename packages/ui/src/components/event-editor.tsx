import { type ReactNode, useId } from "react";
import { Repeat } from "../icons.js";
import { addDays, daysFrom } from "../lib/agenda-time.js";
import { calendarColorClasses } from "../lib/calendar-color.js";
import { cn } from "../lib/cn.js";
import { NO_REPEAT, repeatChoices } from "../lib/recurrence.js";
import type { CalendarDescriptor, EventDraft } from "./calendar-types.js";
import { Checkbox } from "./ui/checkbox.js";
import { Input } from "./ui/input.js";
import { Label } from "./ui/label.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";

export interface EventFieldProps {
	draft: EventDraft;
	onChange: (draft: EventDraft) => void;
	/** Grows the controls to a thumb target. */
	touch?: boolean;
}

const setField = <K extends keyof EventDraft>(
	{ draft, onChange }: Pick<EventFieldProps, "draft" | "onChange">,
	key: K,
	value: EventDraft[K],
) => onChange({ ...draft, [key]: value });

/** A labelled field group, as the pane and the wizard steps lay fields out. */
export function EventField({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-2">
			<span className="text-xs font-semibold uppercase tracking-wider text-faint">
				{label}
			</span>
			{children}
		</div>
	);
}

/**
 * An end before the start is a span the calendar reads backwards, not a night
 * that runs over — a night that runs over ends on the next day, and says so.
 * The form names the problem and refuses to save it rather than swapping the
 * fields behind whoever typed them.
 */
export function endsBeforeStart(draft: EventDraft): boolean {
	if (draft.date === "" || draft.endDate === "") return false;
	if (draft.allDay) return draft.endDate < draft.date;
	if (draft.startTime === "" || draft.endTime === "") return false;
	return (
		`${draft.endDate}T${draft.endTime}` < `${draft.date}T${draft.startTime}`
	);
}

export function withStartDate(draft: EventDraft, date: string): EventDraft {
	if (date === "") return { ...draft, date };
	if (draft.endDate === "") return { ...draft, date, endDate: date };
	if (draft.date === "") return { ...draft, date };
	return {
		...draft,
		date,
		endDate: addDays(date, daysFrom(draft.date, draft.endDate)),
	};
}

export function withAllDay(draft: EventDraft, allDay: boolean): EventDraft {
	const overnight =
		draft.date !== "" &&
		draft.endDate === addDays(draft.date, 1) &&
		draft.startTime !== "" &&
		draft.endTime !== "" &&
		draft.endTime < draft.startTime;
	if (allDay && overnight) return { ...draft, allDay, endDate: draft.date };
	const collapsedOvernight =
		!allDay &&
		draft.date !== "" &&
		draft.endDate === draft.date &&
		draft.startTime !== "" &&
		draft.endTime !== "" &&
		draft.endTime < draft.startTime;
	if (collapsedOvernight) {
		return { ...draft, allDay, endDate: addDays(draft.date, 1) };
	}
	return { ...draft, allDay };
}

export function EventWhenField({ draft, onChange, touch }: EventFieldProps) {
	const fieldHeight = touch ? "min-h-11" : "";
	const backwards = endsBeforeStart(draft);
	const messageId = useId();
	const invalid = {
		"aria-invalid": backwards,
		"aria-describedby": backwards ? messageId : undefined,
	};
	const dateClass = cn("w-auto", fieldHeight);
	const timeClass = cn("w-auto", fieldHeight);
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex flex-wrap items-center gap-2">
				<Input
					type="date"
					value={draft.date}
					aria-label="Date"
					{...invalid}
					onChange={(e) => onChange(withStartDate(draft, e.target.value))}
					className={dateClass}
				/>
				{!draft.allDay && (
					<Input
						type="time"
						value={draft.startTime}
						aria-label="Start time"
						{...invalid}
						onChange={(e) =>
							setField({ draft, onChange }, "startTime", e.target.value)
						}
						className={timeClass}
					/>
				)}
				<span className="text-dense text-faint">to</span>
				<Input
					type="date"
					value={draft.endDate}
					aria-label="End date"
					min={draft.date === "" ? undefined : draft.date}
					{...invalid}
					onChange={(e) =>
						setField({ draft, onChange }, "endDate", e.target.value)
					}
					className={dateClass}
				/>
				{!draft.allDay && (
					<Input
						type="time"
						value={draft.endTime}
						aria-label="End time"
						{...invalid}
						onChange={(e) =>
							setField({ draft, onChange }, "endTime", e.target.value)
						}
						className={timeClass}
					/>
				)}
				<Label>
					<Checkbox
						checked={draft.allDay}
						onCheckedChange={(checked) => onChange(withAllDay(draft, checked))}
					/>
					All day
				</Label>
			</div>
			{backwards && (
				<p id={messageId} className="text-xs text-destructive" role="alert">
					{draft.allDay
						? `Ends before it starts. Move the end to ${draft.date} or later.`
						: `Ends before it starts. Move the end past ${draft.date} ${draft.startTime}, or start earlier.`}
				</p>
			)}
		</div>
	);
}

export function EventCalendarField({
	draft,
	onChange,
	calendars,
	disabled,
	touch,
}: EventFieldProps & {
	calendars: readonly CalendarDescriptor[];
	disabled?: boolean;
}) {
	return (
		<CalendarPicker
			calendars={calendars}
			value={draft.calendarId}
			onChange={(id) => setField({ draft, onChange }, "calendarId", id)}
			disabled={disabled}
			touch={touch}
		/>
	);
}

/**
 * The rule belongs to the series, not to one morning of it. An edit scoped to a
 * single instance reads the rule back instead of offering to change it.
 */
export function EventRepeatField({
	draft,
	onChange,
	touch,
	repeatEditable = true,
}: EventFieldProps & {
	repeatEditable?: boolean;
}) {
	if (!repeatEditable)
		return (
			<p className="flex items-center gap-2 text-dense text-muted-foreground">
				<Repeat className="size-4 shrink-0 text-faint" aria-hidden />
				{draft.repeat === NO_REPEAT ? "Does not repeat" : draft.repeat}
			</p>
		);
	return (
		<RepeatPicker
			value={draft.repeat}
			date={draft.date}
			startTime={draft.startTime}
			onChange={(next) => setField({ draft, onChange }, "repeat", next)}
			className={touch ? "min-h-11" : ""}
		/>
	);
}

/**
 * The rules a date can repeat by, plus whatever rule the event already carries.
 * A rule read out of a mail or typed in a sentence is kept verbatim rather than
 * snapped to the nearest offer — the picker never silently rewrites a rule.
 */
function RepeatPicker({
	value,
	date,
	startTime,
	onChange,
	className,
}: {
	value: string;
	date: string;
	startTime: string;
	onChange: (repeat: string) => void;
	className?: string;
}) {
	const offered = repeatChoices(date, startTime);
	const choices =
		value === NO_REPEAT || offered.includes(value)
			? offered
			: [value, ...offered];
	const options = [
		{ value: NO_REPEAT, label: "Does not repeat" },
		...choices.map((choice) => ({ value: choice, label: choice })),
	];

	return (
		<Select
			items={options}
			value={value}
			onValueChange={(next) => next !== null && onChange(next)}
		>
			<SelectTrigger aria-label="Repeat" className={cn("w-full", className)}>
				<Repeat className="text-muted-foreground" />
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{options.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

export function CalendarPicker({
	calendars,
	value,
	onChange,
	label = "Calendar",
	disabled,
	touch,
}: {
	calendars: readonly CalendarDescriptor[];
	value: string;
	onChange: (calendarId: string) => void;
	label?: string;
	disabled?: boolean;
	touch?: boolean;
}) {
	return (
		<Select
			value={value}
			disabled={disabled}
			onValueChange={(next) => next && onChange(next)}
		>
			<SelectTrigger
				aria-label={label}
				className={cn("w-full", touch && "min-h-11")}
			>
				<SelectValue>
					{(id: string) => {
						const picked = calendars.find((calendar) => calendar.id === id);
						return picked && <CalendarName calendar={picked} />;
					}}
				</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{calendars.map((calendar) => (
					<SelectItem key={calendar.id} value={calendar.id}>
						<CalendarName calendar={calendar} />
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

function CalendarName({ calendar }: { calendar: CalendarDescriptor }) {
	return (
		<span className="flex items-center gap-2">
			<span
				className={cn(
					"size-2 rounded-full",
					calendarColorClasses(calendar.color).solid,
				)}
			/>
			{calendar.name}
		</span>
	);
}
