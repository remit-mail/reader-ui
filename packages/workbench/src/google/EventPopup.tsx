import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	type CalendarDescriptor,
	type CalendarEventData,
	CalendarEventGuests,
	CalendarEventPopupCard,
	CalendarPopover,
	CalendarReplyRow,
	CalendarSheet,
	ConfirmPrompt,
	DESKTOP_MEDIA_QUERY,
	type RsvpState,
	useCalendarChip,
	useMatchMedia,
} from "@remit/ui";
import { Clock, TriangleAlert } from "@remit/ui/icons";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { type Change, needsAnswer } from "./changes";
import { dayOf, HOST, hoursOf, TOUCH } from "./family";

/** One of the two versions, with the button that picks it under it. */
function VersionCard({
	whose,
	lines,
	pick,
	onPick,
}: {
	whose: string;
	lines: string[];
	pick?: string;
	onPick: () => void;
}) {
	return (
		<section className="flex min-w-0 flex-col gap-1 rounded-md border border-border p-2.5 text-dense">
			<h3 className="text-muted-foreground">{whose}</h3>
			{lines.map((line) => (
				<p key={line} className="wrap-anywhere">
					{line}
				</p>
			))}
			<div className="mt-auto pt-1">
				<Button
					variant="secondary"
					className={`${TOUCH} w-full`}
					onClick={onPick}
				>
					{pick}
				</Button>
			</div>
		</section>
	);
}

/** What stands between this event and Google, and the person's answer to it. */
function ChangeNotice({
	change,
	onAnswer,
	onSignIn,
}: {
	change: Change;
	onAnswer: (answer: "keep" | "drop") => void;
	onSignIn?: () => void;
}) {
	const { state, title, reason, mine, google, keep, drop, gone } = change;
	if (state === "waiting")
		return (
			<div className="flex flex-col items-start gap-2 px-2 text-dense">
				<p className="flex gap-3 text-muted-foreground">
					<Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
					<span>
						{title}.{" "}
						{onSignIn
							? "Your change goes to Google after you sign in again."
							: reason}
					</span>
				</p>
				{onSignIn && (
					<Button variant="secondary" className={TOUCH} onClick={onSignIn}>
						Sign in again
					</Button>
				)}
			</div>
		);
	return (
		<div className="flex flex-col gap-3">
			<Alert className="*:[svg]:text-warning">
				<TriangleAlert aria-hidden="true" />
				<AlertTitle>{title}</AlertTitle>
				<AlertDescription>
					{reason}
					{mine && !google && (
						<p className="mt-1 text-foreground">
							You wanted: {mine.join(", ")}
						</p>
					)}
				</AlertDescription>
			</Alert>
			{mine && google ? (
				<div className="grid grid-cols-2 gap-2">
					<VersionCard
						whose="Yours"
						lines={mine}
						pick={keep}
						onPick={() => onAnswer("keep")}
					/>
					<VersionCard
						whose="Google's"
						lines={google}
						pick={drop}
						onPick={() => onAnswer("drop")}
					/>
				</div>
			) : (
				<div className="flex flex-wrap gap-2">
					{keep && (
						<Button
							variant={gone === "keep" ? "destructive" : "secondary"}
							className={TOUCH}
							onClick={() => onAnswer("keep")}
						>
							{keep}
						</Button>
					)}
					<Button
						variant={gone === "drop" ? "destructive" : "secondary"}
						className={TOUCH}
						onClick={() => onAnswer("drop")}
					>
						{drop}
					</Button>
				</div>
			)}
		</div>
	);
}

export interface EventPopupProps {
	event: CalendarEventData;
	calendar: CalendarDescriptor;
	change?: Change;
	onAnswer: (answer: "keep" | "drop") => void;
	onDelete: () => void;
	onSignIn?: () => void;
	onClose: () => void;
}

/** The app's own event popup, with what Google does or doesn't have. */
export function EventPopup({
	event,
	calendar,
	change,
	onAnswer,
	onDelete,
	onSignIn,
	onClose,
}: EventPopupProps) {
	const headingId = useId();
	const [asksDelete, setAsksDelete] = useState(false);
	const anchor = useCalendarChip(event.id);
	const [reply, setReply] = useState<RsvpState>(event.myRsvp);
	const invited = event.attendees.some(({ role }) => role === "organizer");
	const { length } = event.attendees;
	const isDesktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	const asks = change !== undefined && needsAnswer(change);
	const canEdit = !calendar.readOnly && !invited && !asks;
	// A delete doesn't wait for the answer: it takes the place of the change.
	const canDelete =
		!calendar.readOnly && !change?.gone && change?.state !== "refused";
	const card = (
		<CalendarEventPopupCard
			headingId={headingId}
			title={event.title}
			color={calendar.color}
			when={`${dayOf(event)} · ${hoursOf(event)}`}
			location={event.location}
			calendarName={calendar.name}
			availability="Busy"
			onEdit={canEdit ? () => undefined : undefined}
			onDelete={
				canDelete
					? () => (invited ? setAsksDelete(true) : onDelete())
					: undefined
			}
			onClose={onClose}
		>
			{change && (
				<ChangeNotice change={change} onAnswer={onAnswer} onSignIn={onSignIn} />
			)}
			{length > 0 && (
				<CalendarEventGuests
					attendees={event.attendees}
					counts={{
						accepted: length,
						declined: 0,
						tentative: 0,
						needsAction: 0,
					}}
				/>
			)}
			{invited && <CalendarReplyRow current={reply} onAnswer={setReply} />}
		</CalendarEventPopupCard>
	);
	// Beside an event there is no room on a phone for the whole question.
	const asSheet = change && (asks || onSignIn) && !isDesktop;
	return (
		<>
			{asSheet ? (
				createPortal(
					<CalendarSheet labelledBy={headingId} onDismiss={onClose}>
						{card}
					</CalendarSheet>,
					document.body,
				)
			) : (
				<CalendarPopover
					anchor={anchor}
					anchorKey={`${event.id}:${anchor ? "chip" : "none"}`}
					labelledBy={headingId}
				>
					{card}
				</CalendarPopover>
			)}
			<ConfirmPrompt
				isOpen={asksDelete}
				title="Delete it from your calendar?"
				description={`It stays with the others. To let ${HOST} know, answer No instead.`}
				confirmLabel="Delete it"
				cancelLabel="Keep it"
				destructive
				onConfirm={onDelete}
				onCancel={() => setAsksDelete(false)}
			/>
		</>
	);
}
