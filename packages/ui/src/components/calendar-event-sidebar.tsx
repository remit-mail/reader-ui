import type { ReactNode, Ref } from "react";
import { X } from "../icons.js";
import { invalidGuest } from "../lib/guest-list.js";
import {
	type CalendarFailure,
	CalendarFailureBlock,
} from "./calendar-event-popup.js";
import {
	CalendarGuestsField,
	type CalendarSender,
	CalendarSenderField,
	type GuestSuggestion,
} from "./calendar-guests.js";
import type { CalendarDescriptor, EventDraft } from "./calendar-types.js";
import {
	EventCalendarField,
	EventField,
	EventRepeatField,
	EventWhenField,
	endsBeforeStart,
} from "./event-editor.js";
import { TimeZoneCombobox } from "./time-zone-combobox.js";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";
import { Textarea } from "./ui/textarea.js";

export interface CalendarEventSidebarProps {
	heading: string;
	draft: EventDraft;
	onChange: (draft: EventDraft) => void;
	/** Only the calendars that accept writes. */
	calendars: readonly CalendarDescriptor[];
	/** A stored event stays in its calendar. */
	calendarEditable: boolean;
	repeatEditable: boolean;
	timeZone: string;
	timeZones: readonly string[];
	onTimeZone: (timeZone: string) => void;
	busy: boolean;
	onBusy: (busy: boolean) => void;
	onSave: () => void;
	onCancel: () => void;
	saving?: boolean;
	/** The save button, "Save" unless the form adds something. */
	saveLabel?: string;
	/** Why the draft cannot be saved yet. */
	problem?: string;
	failure?: CalendarFailure;
	failureRef?: Ref<HTMLDivElement>;
	titleRef?: Ref<HTMLInputElement>;
	/** The scope question or the discard confirm, over the form. */
	children?: ReactNode;
	/** Absent where the reader cannot change the guest list: an invitation from someone else. */
	guests?: {
		suggestions: readonly GuestSuggestion[];
		pending?: boolean;
		onQuery: (query: string) => void;
		senders: readonly CalendarSender[];
		sender: string;
		onSender: (accountId: string) => void;
		/** A stored event keeps the organizer it was sent from. */
		senderEditable: boolean;
	};
}

/** The full editor beside the grid, after Google Calendar's event page. */
export function CalendarEventSidebar({
	heading,
	draft,
	onChange,
	calendars,
	calendarEditable,
	repeatEditable,
	timeZone,
	timeZones,
	onTimeZone,
	busy,
	onBusy,
	onSave,
	onCancel,
	saving = false,
	saveLabel = "Save",
	problem = "",
	failure,
	failureRef,
	titleRef,
	children,
	guests,
}: CalendarEventSidebarProps) {
	const showAs = [
		{ value: "busy", label: "Busy" },
		{ value: "free", label: "Free" },
	];
	const backwards = endsBeforeStart(draft);
	const blocked =
		guests !== undefined && invalidGuest(draft.guests) !== undefined;
	return (
		<form
			aria-label={heading}
			data-event-sidebar=""
			className="flex h-full min-h-0 flex-col bg-card"
			onSubmit={(event) => {
				event.preventDefault();
				if (!saving && !backwards && !blocked) onSave();
			}}
		>
			<div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2">
				<h2 className="text-sm font-medium text-foreground">{heading}</h2>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Close"
					onClick={onCancel}
					className="text-muted-foreground"
				>
					<X className="size-4" />
				</Button>
			</div>
			<div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
				<Input
					ref={titleRef}
					aria-label="Title"
					placeholder="Add title"
					value={draft.title}
					onChange={(event) =>
						onChange({ ...draft, title: event.target.value })
					}
					className="w-full"
				/>
				<EventWhenField draft={draft} onChange={onChange} />
				<EventField label="Time zone">
					<TimeZoneCombobox
						aria-label="Time zone"
						zones={timeZones}
						value={timeZone}
						onChange={onTimeZone}
						className="w-full"
					/>
				</EventField>
				<EventField label="Repeat">
					<EventRepeatField
						draft={draft}
						onChange={onChange}
						repeatEditable={repeatEditable}
					/>
				</EventField>
				<EventField label="Calendar">
					<EventCalendarField
						draft={draft}
						onChange={onChange}
						calendars={calendars}
						disabled={!calendarEditable}
					/>
				</EventField>
				<EventField label="Location">
					<Input
						aria-label="Location"
						placeholder="Add location"
						value={draft.location}
						onChange={(event) =>
							onChange({ ...draft, location: event.target.value })
						}
						className="w-full"
					/>
				</EventField>
				<EventField label="Show as">
					<Select
						items={showAs}
						value={busy ? "busy" : "free"}
						onValueChange={(next) => onBusy(next === "busy")}
					>
						<SelectTrigger aria-label="Show as" className="w-full">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{showAs.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</EventField>
				<EventField label="Description">
					<Textarea
						aria-label="Description"
						placeholder="Add description"
						rows={5}
						value={draft.notes}
						onChange={(event) =>
							onChange({ ...draft, notes: event.target.value })
						}
					/>
				</EventField>
				{guests && (
					<EventField label="Guests">
						<CalendarGuestsField
							value={draft.guests}
							onChange={(value) => onChange({ ...draft, guests: value })}
							suggestions={guests.suggestions}
							pending={guests.pending}
							onQuery={guests.onQuery}
						/>
					</EventField>
				)}
				{guests && draft.guests.length > 0 && guests.senders.length > 0 && (
					<EventField label="Send invitations from">
						<CalendarSenderField
							label="Send invitations from"
							senders={guests.senders}
							value={guests.sender}
							onChange={guests.onSender}
							disabled={!guests.senderEditable}
						/>
						<p className="mt-1 text-xs text-muted-foreground">
							Default set in Settings, Calendars
						</p>
					</EventField>
				)}
				{children}
			</div>
			<div className="flex shrink-0 flex-col gap-2 border-t border-border px-4 py-3">
				{problem !== "" && (
					<p role="alert" className="text-dense text-destructive">
						{problem}
					</p>
				)}
				{failure && (
					<CalendarFailureBlock failure={failure} focusRef={failureRef} />
				)}
				<div className="flex justify-end gap-2">
					<Button variant="outline" size="lg" onClick={onCancel}>
						Cancel
					</Button>
					<Button
						size="lg"
						type="submit"
						disabled={saving || backwards || blocked}
					>
						{saving ? "Saving…" : saveLabel}
					</Button>
				</div>
			</div>
		</form>
	);
}
