import type { ReactNode } from "react";
import {
	BellOff,
	Calendar,
	Check,
	Clock,
	MapPin,
	RotateCcwClock,
	Trash,
	X,
} from "../icons.js";
import { calendarColorClasses } from "../lib/calendar-color.js";
import { cn } from "../lib/cn.js";
import { CalendarClashStrip } from "./calendar-clash-strip.js";
import { CalendarParseBadge } from "./calendar-parse-badge.js";
import type {
	CalendarClashCheck,
	CalendarColorId,
	CalendarInvite,
	RsvpState,
} from "./calendar-types.js";
import { FailureAlert } from "./failure-alert.js";
import { RsvpBadge } from "./rsvp-badge.js";
import { Button } from "./ui/button.js";

/**
 * The invitation, rendered as the thing it is instead of an attachment nobody
 * opens. What saying yes would cost is stated above the button — before the
 * answer, not after it — and it is stated across accounts, which is where the
 * collisions that actually hurt live.
 *
 * The button reads "Add to calendar" because that is all it does. This plan
 * sends no iMIP reply, so the organiser learns nothing from it, and the card
 * says so where the press happens rather than in a settings page.
 */

export interface CalendarInviteCardProps {
	invite: CalendarInvite;
	/** Already formatted by the caller. */
	whenText: string;
	/** The calendar the event would land on. */
	calendarName: string;
	color: CalendarColorId;
	/** Everything already booked over the proposed span. */
	clashes: CalendarClashCheck;
	/** Reads the calendars again after a check that failed. */
	onCheckAgain?: () => void;
	rsvp: RsvpState;
	onAdd: () => void;
	/** Wired only where a tentative answer can be stored. */
	onTentative?: () => void;
	onDecline: () => void;
	/**
	 * Takes an answer back, or keeps a cancelled event. Wired only where the
	 * store can undo the answer; an answer it cannot take back offers no Change.
	 */
	onReopen?: () => void;
	onOfferOtherTimes: () => void;
	/**
	 * Stops invitations arriving from the mail's sender being offered at all.
	 * The rule is written against the message's From, which is not always the
	 * organiser — a forwarded invitation names someone else — so the button
	 * names whoever the rule will match.
	 */
	mute?: { sender: string; onMute: () => void };
	/** Wired only for a cancellation the reader has not acted on. */
	onRemove?: () => void;
	/** Wired only when a later message carries a higher SEQUENCE. */
	onOpenNewer?: () => void;
	/** An answer is on its way to the server; the buttons wait for it. */
	busy?: boolean;
	/** Why the last answer did not land, in words the reader can act on. */
	failure?: string;
	/** A prefilled issue report for the failure above. */
	reportHref?: string;
	/**
	 * Why nothing can be written to a calendar yet, and the way to fix it. Set,
	 * it holds Add, Maybe and Remove; the answers that write nothing stay live.
	 */
	addBlocked?: ReactNode;
	touch?: boolean;
	className?: string;
}

const tallyOrder: RsvpState[] = [
	"accepted",
	"tentative",
	"declined",
	"noReply",
];

const tallyWord: Record<RsvpState, string> = {
	accepted: "coming",
	tentative: "maybe",
	declined: "not coming",
	noReply: "no reply",
};

const answeredText = (
	state: CalendarInvite["state"],
	rsvp: RsvpState,
): string => {
	if (state === "dismissed") return "You dismissed this";
	return rsvp === "declined" ? "You declined" : "On your calendar";
};

export function CalendarInviteCard({
	invite,
	whenText,
	calendarName,
	color,
	clashes,
	onCheckAgain,
	rsvp,
	onAdd,
	onTentative,
	onDecline,
	onReopen,
	onOfferOtherTimes,
	mute,
	onRemove,
	onOpenNewer,
	busy = false,
	failure = "",
	reportHref,
	addBlocked,
	touch,
	className,
}: CalendarInviteCardProps) {
	const hue = calendarColorClasses(color);
	const stale = invite.state === "superseded" || invite.state === "cancelled";
	const asking = rsvp === "noReply" && invite.state !== "dismissed";
	const unchecked = typeof clashes === "string";
	const attendees = invite.proposed.attendees;
	const tally = tallyOrder
		.map((state) => ({
			state,
			count: attendees.filter((person) => person.rsvp === state).length,
		}))
		.filter((entry) => entry.count > 0)
		.map((entry) => `${entry.count} ${tallyWord[entry.state]}`)
		.join(" · ");

	return (
		<section
			className={cn(
				"flex flex-col gap-3 rounded-lg border border-border bg-popover p-3",
				className,
			)}
		>
			<div className="flex items-center gap-2">
				<span className={cn("size-2.5 shrink-0 rounded-full", hue.solid)} />
				<span className="min-w-0 flex-1 truncate text-xs uppercase tracking-wider text-faint">
					Invitation from {invite.organizerName} · {calendarName}
				</span>
				<CalendarParseBadge method={invite.method} />
			</div>

			<div className={cn(stale && "opacity-60")}>
				<h3 className="text-body font-semibold text-foreground">
					{invite.proposed.title}
				</h3>
				<p className="mt-1 flex items-center gap-2 text-dense text-foreground">
					<Clock className="size-4 shrink-0 text-faint" aria-hidden />
					{whenText}
				</p>
				{invite.proposed.location !== "" && (
					<p className="mt-1 flex items-center gap-2 text-dense text-muted-foreground">
						<MapPin className="size-4 shrink-0 text-faint" aria-hidden />
						{invite.proposed.location}
					</p>
				)}
			</div>

			{invite.state === "superseded" && (
				<div className="flex items-start gap-2 rounded-md border border-warning/40 tint [--c:var(--fabric-warn)] p-2">
					<RotateCcwClock
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden
					/>
					<div className="min-w-0 flex-1">
						<p className="text-xs font-semibold text-warning">
							{invite.organizerName} has sent a newer version of this.
						</p>
						<p className="mt-1 text-xs text-foreground">
							This one is revision {invite.sequence} and is out of date. The
							newer message carries the one to answer.
						</p>
						{onOpenNewer && (
							<Button
								variant="secondary"
								size={touch ? "default" : "sm"}
								onClick={onOpenNewer}
								className={cn("mt-2", touch && "min-h-11")}
							>
								Open the newer invitation
							</Button>
						)}
					</div>
				</div>
			)}

			{invite.state === "cancelled" && (
				<div className="flex items-start gap-2 rounded-md border border-destructive/40 tint [--c:var(--fabric-bad)] p-2">
					<X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
					<div className="min-w-0 flex-1">
						<p className="text-xs font-semibold text-destructive">
							{invite.organizerName} cancelled this.
						</p>
						<p className="mt-1 text-xs text-foreground">
							It is still on your calendar. Nothing comes off it until you say
							so.
						</p>
						{onRemove && (
							<div className={cn("mt-2 flex gap-2", touch && "flex-wrap")}>
								<Button
									size={touch ? "default" : "sm"}
									onClick={onRemove}
									disabled={busy || addBlocked !== undefined}
									className={cn(touch && "min-h-11 flex-1")}
								>
									<Trash />
									Remove from calendar
								</Button>
								{onReopen && (
									<Button
										variant="secondary"
										size={touch ? "default" : "sm"}
										onClick={onReopen}
										disabled={busy}
										className={cn(touch && "min-h-11 flex-1")}
									>
										Keep it
									</Button>
								)}
							</div>
						)}
					</div>
				</div>
			)}

			{!stale && (
				<div role="status">
					{asking || (unchecked && rsvp === "declined") ? (
						// Until an answer is in, the busy time can already hold this event.
						<CalendarClashStrip
							clashes={busy ? "saving" : clashes}
							onCheckAgain={onCheckAgain}
							steady
						/>
					) : (
						<p className="flex min-h-18 items-center gap-2 rounded-md border border-border bg-muted p-2 text-xs text-muted-foreground">
							<Check className="size-3.5 shrink-0" aria-hidden />
							{invite.organizerName} was not notified.
						</p>
					)}
				</div>
			)}

			{attendees.length > 0 && (
				<p className="text-xs uppercase tracking-wider text-faint">
					{attendees.length} guests{tally === "" ? "" : ` · ${tally}`}
				</p>
			)}

			{failure !== "" && (
				<FailureAlert title={failure} reportHref={reportHref} />
			)}

			{!stale &&
				(asking ? (
					<div className="flex flex-col gap-2 border-t border-border pt-3">
						<div className={cn("flex gap-2", touch && "flex-wrap")}>
							<Button
								size={touch ? "default" : "sm"}
								onClick={onAdd}
								disabled={busy || addBlocked !== undefined}
								className={cn(touch && "min-h-11 flex-1")}
							>
								<Calendar />
								Add to calendar
							</Button>
							{onTentative && (
								<Button
									variant="secondary"
									size={touch ? "default" : "sm"}
									onClick={onTentative}
									disabled={busy || addBlocked !== undefined}
									className={cn(touch && "min-h-11 flex-1")}
								>
									Maybe
								</Button>
							)}
							<Button
								variant="secondary"
								size={touch ? "default" : "sm"}
								onClick={onDecline}
								disabled={busy}
								className={cn(touch && "min-h-11 flex-1")}
							>
								<X />
								Decline
							</Button>
						</div>
						<Button
							variant="ghost"
							size={touch ? "default" : "sm"}
							onClick={onOfferOtherTimes}
							disabled={unchecked}
							className={cn("self-start", touch && "min-h-11 w-full")}
						>
							Offer other times
						</Button>
						{mute && (
							<Button
								variant="ghost"
								size={touch ? "default" : "sm"}
								onClick={mute.onMute}
								disabled={busy}
								className={cn(
									"h-auto min-h-7 max-w-full self-start whitespace-normal wrap-anywhere",
									touch && "min-h-11 w-full",
								)}
							>
								<BellOff />
								{`Stop offering invitations from ${mute.sender}`}
							</Button>
						)}
						<p className="text-xs text-faint">
							{invite.organizerName} is not notified. Reader writes this to your
							calendar and sends no reply — tell them in the thread.
						</p>
					</div>
				) : (
					<div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
						<span className="flex items-center gap-1.5 text-dense text-foreground">
							{answeredText(invite.state, rsvp)}
							{invite.state !== "dismissed" && <RsvpBadge rsvp={rsvp} />}
						</span>
						{onReopen && (
							<Button
								variant="ghost"
								size={touch ? "default" : "sm"}
								onClick={onReopen}
								disabled={busy}
								className={touch ? "min-h-11" : ""}
							>
								Change
							</Button>
						)}
						{rsvp === "declined" && (
							<Button
								variant="secondary"
								size={touch ? "default" : "sm"}
								onClick={onOfferOtherTimes}
								disabled={unchecked}
								className={touch ? "min-h-11" : ""}
							>
								Offer other times
							</Button>
						)}
					</div>
				))}

			{addBlocked !== undefined && (stale || clashes !== "reading") && (
				<div className="rounded-md border border-warning/40 tint [--c:var(--fabric-warn)] p-2 text-xs text-foreground">
					{addBlocked}
				</div>
			)}
		</section>
	);
}
