import { useId, useRef, useState } from "react";
import { Check, CircleQuestionMark, Clock3, Crown, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import { type GuestEntry, parseGuest, withGuest } from "../lib/guest-list.js";
import {
	type CalendarFailure,
	CalendarFailureBlock,
} from "./calendar-event-popup.js";
import type { CalendarAttendee, RsvpState } from "./calendar-types.js";
import { SuggestCombobox, type Suggestion } from "./suggest-combobox.js";
import { ComboboxInput } from "./ui/combobox.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";

/** A contact the Guests field offers while the reader types. */
export interface GuestSuggestion {
	email: string;
	name: string;
}

export interface CalendarGuestsFieldProps {
	value: readonly GuestEntry[];
	onChange: (value: GuestEntry[]) => void;
	/** Contacts matching what is being typed. */
	suggestions: readonly GuestSuggestion[];
	/** What is being typed, so the caller can look contacts up. */
	onQuery: (query: string) => void;
	touch?: boolean;
}

const chip =
	"inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-dense";

/**
 * Guests as chips, added by typing an address or picking a contact. An entry
 * that is not an address stays as a chip marked invalid and named under the
 * field, so the reader fixes or removes it before the event can be saved.
 */
export function CalendarGuestsField({
	value,
	onChange,
	suggestions,
	onQuery,
	touch = false,
}: CalendarGuestsFieldProps) {
	const noteId = useId();
	const [draft, setDraft] = useState("");
	const highlighted = useRef<Suggestion | undefined>(undefined);
	const guests = value;
	const invalid = guests.find((guest) => !guest.valid);

	const commit = (text: string) => {
		if (text.trim() === "") return;
		const picked = suggestions.find(
			(suggestion) => suggestion.email === text.trim().toLowerCase(),
		);
		const entry = picked
			? parseGuest(
					picked.name === ""
						? picked.email
						: `${picked.name} <${picked.email}>`,
				)
			: parseGuest(text);
		onChange(withGuest(guests, entry));
		setDraft("");
		onQuery("");
	};

	const remove = (guest: GuestEntry) =>
		onChange(guests.filter((other) => other !== guest));

	return (
		<div className="flex flex-col gap-2">
			{guests.length > 0 && (
				<ul aria-label="Guests" className="flex flex-wrap gap-1.5">
					{guests.map((guest) => (
						<li
							key={guest.text}
							className={cn(
								chip,
								guest.valid
									? "border-border bg-muted text-foreground"
									: "border-destructive tint [--c:var(--fabric-bad)]",
							)}
						>
							<span className="truncate">
								{guest.valid ? guest.displayName : guest.text}
							</span>
							<button
								type="button"
								aria-label={`Remove ${guest.valid ? guest.email : guest.text}`}
								onClick={() => remove(guest)}
								className="rounded-full p-0.5 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
							>
								<X className="size-3" />
							</button>
						</li>
					))}
				</ul>
			)}
			<SuggestCombobox
				value={draft}
				onValueChange={(text) => {
					if (/[,;]$/.test(text)) {
						commit(text.slice(0, -1));
						return;
					}
					setDraft(text);
					onQuery(text);
				}}
				suggestions={suggestions.map(({ email, name }) => ({
					value: email,
					...(name === "" ? {} : { label: name, hint: email }),
				}))}
				onPick={(suggestion) => commit(suggestion.value)}
				label="Guest suggestions"
				onHighlight={(suggestion) => {
					highlighted.current = suggestion;
				}}
			>
				<ComboboxInput
					aria-label="Guests"
					aria-describedby={invalid ? noteId : undefined}
					aria-invalid={invalid ? true : undefined}
					placeholder="Add guests"
					autoComplete="off"
					showTrigger={false}
					onKeyDown={(event) => {
						if (event.key !== "Enter" || highlighted.current) return;
						if (draft.trim() === "") return;
						event.preventDefault();
						commit(draft);
					}}
					onBlur={() => commit(draft)}
					className={touch ? "h-11" : ""}
				/>
			</SuggestCombobox>
			{invalid && (
				<p id={noteId} role="status" className="text-dense text-destructive">
					{invalid.text} is not an email address. Fix or remove it to save.
				</p>
			)}
		</div>
	);
}

/** One of the reader's accounts, as a sending-account list offers it. */
export interface CalendarSender {
	accountId: string;
	email: string;
}

export interface CalendarSenderFieldProps {
	label: string;
	senders: readonly CalendarSender[];
	value: string;
	onChange: (accountId: string) => void;
	disabled?: boolean;
	touch?: boolean;
}

/** The account an event's invitations go out from. */
export function CalendarSenderField({
	label,
	senders,
	value,
	onChange,
	disabled = false,
	touch = false,
}: CalendarSenderFieldProps) {
	const options = senders.map((sender) => ({
		value: sender.accountId,
		label: sender.email,
	}));
	return (
		<Select
			items={options}
			value={value}
			disabled={disabled}
			onValueChange={(next) => next && onChange(next)}
		>
			<SelectTrigger
				aria-label={label}
				className={cn("w-full", touch && "h-11")}
			>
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

/** How many guests gave each answer, as the server counts them. */
export interface CalendarGuestCounts {
	accepted: number;
	declined: number;
	tentative: number;
	needsAction: number;
}

const TALLY_WORDS: [keyof CalendarGuestCounts, string][] = [
	["accepted", "yes"],
	["declined", "no"],
	["tentative", "maybe"],
	["needsAction", "awaiting"],
];

const tallyOf = (counts: CalendarGuestCounts): string =>
	TALLY_WORDS.flatMap(([answer, word]) =>
		counts[answer] === 0 ? [] : [`${counts[answer]} ${word}`],
	).join(", ");

const answerMark = (rsvp: RsvpState) => {
	if (rsvp === "accepted")
		return <Check className="size-3.5 text-success" aria-label="Yes" />;
	if (rsvp === "declined")
		return <X className="size-3.5 text-destructive" aria-label="No" />;
	if (rsvp === "tentative")
		return (
			<CircleQuestionMark
				className="size-3.5 text-muted-foreground"
				aria-label="Maybe"
			/>
		);
	return <Clock3 className="size-3.5 text-faint" aria-label="Awaiting" />;
};

/**
 * The guest list in the event popup: how many, how they answered, and who,
 * with the organizer marked. Read-only: the guest list changes in the editor.
 */
export function CalendarEventGuests({
	attendees,
	counts,
}: {
	attendees: readonly CalendarAttendee[];
	counts: CalendarGuestCounts;
}) {
	if (attendees.length === 0) return null;
	return (
		<section
			aria-label="Guests"
			className="flex flex-col gap-1.5 px-2 text-dense"
		>
			<p className="font-medium text-foreground">
				{attendees.length} {attendees.length === 1 ? "guest" : "guests"}
			</p>
			<p className="text-muted-foreground">{tallyOf(counts)}</p>
			<ul className="flex flex-col gap-1">
				{attendees.map((attendee) => (
					<li key={attendee.email} className="flex items-center gap-2">
						{answerMark(attendee.rsvp)}
						<span className="min-w-0 truncate">
							{attendee.name === "" ? attendee.email : attendee.name}
						</span>
						{attendee.role === "organizer" && (
							<span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
								<Crown className="size-3" aria-hidden="true" />
								Organizer
							</span>
						)}
					</li>
				))}
			</ul>
		</section>
	);
}

/** An answer a guest can give. */
export type CalendarAnswer = "accepted" | "declined" | "tentative";

const ANSWERS: [CalendarAnswer, string][] = [
	["accepted", "Yes"],
	["declined", "No"],
	["tentative", "Maybe"],
];

export interface CalendarReplyRowProps {
	/** The answer the reader has given, `noReply` when none yet. */
	current: RsvpState;
	onAnswer: (answer: CalendarAnswer) => void;
	sending?: boolean;
	failure?: CalendarFailure;
}

/** `Going?` with Yes, No and Maybe, the current answer pressed. */
export function CalendarReplyRow({
	current,
	onAnswer,
	sending = false,
	failure,
}: CalendarReplyRowProps) {
	return (
		<div className="flex flex-col gap-2 border-t border-border px-2 pt-3">
			<fieldset className="flex items-center gap-2">
				<legend className="sr-only">Going?</legend>
				<span aria-hidden="true" className="mr-1 text-dense text-foreground">
					Going?
				</span>
				{ANSWERS.map(([answer, label]) => (
					<button
						key={answer}
						type="button"
						aria-pressed={current === answer}
						disabled={sending}
						onClick={() => onAnswer(answer)}
						className={cn(
							"h-8 rounded-full border px-3 text-dense font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
							current === answer
								? "border-primary bg-primary text-primary-foreground"
								: "border-border hover:bg-muted",
						)}
					>
						{label}
					</button>
				))}
			</fieldset>
			{failure && <CalendarFailureBlock failure={failure} />}
		</div>
	);
}

export interface CalendarInvitationsNotSentProps {
	/** The guests whose invitation, update or cancellation did not go out. */
	missed: readonly string[];
	onRetry: () => void;
	reportHref: string;
	onDismiss: () => void;
}

/** The event is saved; these guests were not reached. */
export function CalendarInvitationsNotSent({
	missed,
	onRetry,
	reportHref,
	onDismiss,
}: CalendarInvitationsNotSentProps) {
	if (missed.length === 0) return null;
	const names = missed.join(", ");
	return (
		<div
			role="alert"
			className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 tint [--c:var(--fabric-bad)] px-3 py-2 text-dense"
		>
			<p className="text-destructive">
				Saved, but the {missed.length === 1 ? "invitation" : "invitations"} to{" "}
				{names} didn't go out.
			</p>
			<button
				type="button"
				onClick={onRetry}
				className="rounded-md border border-border bg-card px-3 py-1 font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
			>
				Try again
			</button>
			<a
				href={reportHref}
				target="_blank"
				rel="noreferrer"
				className="font-medium text-primary hover:underline"
			>
				Report an issue
			</a>
			<button
				type="button"
				aria-label="Dismiss"
				onClick={onDismiss}
				className="ml-auto rounded-full p-1 text-muted-foreground hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
			>
				<X className="size-4" />
			</button>
		</div>
	);
}

export interface CalendarCancellationsSentProps {
	/** The guests a deleted event's cancellation is going to. */
	guests: readonly string[];
	onDismiss: () => void;
}

/** The event is deleted; these guests are being told. */
export function CalendarCancellationsSent({
	guests,
	onDismiss,
}: CalendarCancellationsSentProps) {
	if (guests.length === 0) return null;
	return (
		<div
			role="status"
			className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted px-3 py-2 text-dense"
		>
			<p className="text-foreground">
				Deleted. A cancellation is going to {guests.join(", ")}.
			</p>
			<button
				type="button"
				aria-label="Dismiss"
				onClick={onDismiss}
				className="ml-auto rounded-full p-1 text-muted-foreground hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
			>
				<X className="size-4" />
			</button>
		</div>
	);
}
