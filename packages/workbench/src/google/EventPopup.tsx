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
	DESKTOP_MEDIA_QUERY,
	type RsvpState,
	useCalendarChip,
	useMatchMedia,
} from "@remit/ui";
import { Clock, TriangleAlert } from "@remit/ui/icons";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { type Change, needsAnswer } from "./changes";
import { dayOf, hoursOf, TOUCH, type Version } from "./family";

/** One of the two versions, with the button that picks it under it. */
function VersionCard({
	whose,
	version,
	other,
	pick,
	onPick,
}: {
	whose: string;
	version: Version;
	other: Version;
	pick: string;
	onPick: () => void;
}) {
	const lines = [dayOf, hoursOf, ({ location }: Version) => location];
	return (
		<section className="flex min-w-0 flex-col gap-1 rounded-md border border-border p-2.5 text-dense">
			<h3 className="text-muted-foreground">{whose}</h3>
			{lines.map((read) => {
				const text = read(version);
				return (
					<p
						key={text}
						className={
							text === read(other) ? "text-muted-foreground" : "font-semibold"
						}
					>
						{text}
					</p>
				);
			})}
			<Button
				variant="secondary"
				className={`${TOUCH} mt-auto w-full`}
				onClick={onPick}
			>
				{pick}
			</Button>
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
	const { event, state, title, says, mine, keep, drop, gone } = change;
	if (state === "waiting")
		return (
			<div className="flex flex-col items-start gap-2 px-2 text-dense">
				<p className="flex gap-3 text-muted-foreground">
					<Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
					<span>
						{title}.{" "}
						{onSignIn
							? "Your change goes to Google after you sign in again."
							: says}
					</span>
				</p>
				{onSignIn && (
					<Button variant="secondary" className={TOUCH} onClick={onSignIn}>
						Sign in again
					</Button>
				)}
			</div>
		);
	const compare = state === "two versions" && mine !== undefined;
	return (
		<div className="flex flex-col gap-3">
			<Alert className="*:[svg]:text-warning">
				<TriangleAlert aria-hidden="true" />
				<AlertTitle>{title}</AlertTitle>
				<AlertDescription>
					{says}
					{mine && !compare && (
						<p className="mt-1 text-foreground">
							You wanted: {dayOf(mine)}, {hoursOf(mine)}
						</p>
					)}
				</AlertDescription>
			</Alert>
			{compare ? (
				<div className="grid grid-cols-2 gap-2">
					<VersionCard
						whose="Yours"
						version={mine}
						other={event}
						pick={keep}
						onPick={() => onAnswer("keep")}
					/>
					<VersionCard
						whose="Google's"
						version={event}
						other={mine}
						pick={drop}
						onPick={() => onAnswer("drop")}
					/>
				</div>
			) : (
				<div className="flex flex-wrap gap-2">
					{(["keep", "drop"] as const).map((answer) => (
						<Button
							key={answer}
							variant={gone === answer ? "destructive" : "secondary"}
							className={TOUCH}
							onClick={() => onAnswer(answer)}
						>
							{answer === "keep" ? keep : drop}
						</Button>
					))}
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
	onSignIn?: () => void;
	onClose: () => void;
}

/** The app's own event popup, with what Google does or doesn't have. */
export function EventPopup({
	event,
	calendar,
	change,
	onAnswer,
	onSignIn,
	onClose,
}: EventPopupProps) {
	const headingId = useId();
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
			onDelete={canDelete ? () => undefined : undefined}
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
	if (change && (asks || onSignIn) && !isDesktop)
		return createPortal(
			<CalendarSheet labelledBy={headingId} onDismiss={onClose}>
				{card}
			</CalendarSheet>,
			document.body,
		);
	return (
		<CalendarPopover
			anchor={anchor}
			anchorKey={`${event.id}:${anchor ? "chip" : "none"}`}
			labelledBy={headingId}
		>
			{card}
		</CalendarPopover>
	);
}
