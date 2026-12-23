import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	CalendarClashStrip,
	CalendarInviteCard,
	calendarColorClasses,
	cn,
	DESKTOP_MEDIA_QUERY,
	RsvpBadge,
	type RsvpState,
	SidePanel,
	useMatchMedia,
} from "@remit/ui";
import { BellOff, Clock, MapPin, TriangleAlert } from "@remit/ui/icons";
import { type ReactNode, useRef, useState } from "react";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { dayOf, HOST, hoursOf, OWN, PICNIC, TOUCH } from "./family";

const ANSWERS: { rsvp: RsvpState; label: string }[] = [
	{ rsvp: "accepted", label: "Accept" },
	{ rsvp: "tentative", label: "Maybe" },
	{ rsvp: "declined", label: "Decline" },
];

/** The two others come. */
const GUESTS: Record<RsvpState, string> = {
	noReply: "3 guests · 2 coming · 1 no reply",
	accepted: "3 guests · 3 coming",
	tentative: "3 guests · 2 coming · 1 maybe",
	declined: "3 guests · 2 coming · 1 not coming",
};

export interface InvitationProps {
	answer?: RsvpState;
	/**
	 * Where the answer is: on its way, at Google, held by an earlier answer or
	 * delete, stuck here, or nowhere, because Google doesn't have the invitation.
	 */
	state?: "sending" | "sent" | "held" | "not reached" | "not at Google";
}

const Notice = ({
	title,
	children,
	action,
	onAction,
}: {
	title: string;
	children?: ReactNode;
	action: string;
	onAction?: () => void;
}) => (
	<Alert className="*:[svg]:text-warning">
		<TriangleAlert aria-hidden="true" />
		<AlertTitle>{title}</AlertTitle>
		<AlertDescription>
			{children}
			<Button
				variant="secondary"
				className={`${TOUCH} mt-1 flex`}
				onClick={onAction}
			>
				{action}
			</Button>
		</AlertDescription>
	</Alert>
);

/** The app's own card, which puts the event in one of remit's calendars. */
function TodaysCard() {
	const [rsvp, setRsvp] = useState<RsvpState>("noReply");
	return (
		<CalendarInviteCard
			invite={{
				id: PICNIC.id,
				threadId: "",
				proposed: {
					...PICNIC,
					attendees: PICNIC.attendees.map((guest) =>
						guest.name === "Alice" ? { ...guest, rsvp } : guest,
					),
				},
				organizerName: HOST,
				organizerEmail: "tomas@example.org",
				method: "ics",
				evidence: "",
				state: "pending",
				sequence: 0,
			}}
			whenText={`${dayOf(PICNIC)}, ${hoursOf(PICNIC)}`}
			calendarName={OWN.name}
			color={OWN.color}
			clashes={[]}
			rsvp={rsvp}
			onAdd={() => setRsvp("accepted")}
			onTentative={() => setRsvp("tentative")}
			onDecline={() => setRsvp("declined")}
			onReopen={() => setRsvp("noReply")}
			onOfferOtherTimes={() => undefined}
			mute={{ sender: HOST, onMute: () => undefined }}
			touch={!useMatchMedia(DESKTOP_MEDIA_QUERY)}
		/>
	);
}

/**
 * The app's `CalendarInviteCard` for a calendar where Google passes the answer
 * on. Only the answer and the lines about telling the organiser change, and its
 * other parts stay. Drawn apart, because those words are fixed in the card.
 */
export function Invitation({
	answer: first = "noReply",
	state: start = "sent",
}: InvitationProps) {
	const card = useRef<HTMLDivElement>(null);
	const [answer, setAnswer] = useState(first);
	const [state, setState] = useState(start);
	return (
		<>
			<AppStory url="/mail" />
			<SidePanel
				open
				onClose={() => undefined}
				title="Message details"
				initialFocus={card}
			>
				<div ref={card} tabIndex={-1} className="grid gap-3 outline-none">
					{state === "not at Google" ? (
						<>
							<p className="flex gap-2 text-sm">
								<TriangleAlert
									aria-hidden="true"
									className="mt-0.5 size-4 shrink-0 text-warning"
								/>
								Google doesn't have this invitation, so it can't pass your
								answer on.
							</p>
							<TodaysCard />
						</>
					) : (
						<section className="flex flex-col gap-3 rounded-lg border border-border bg-popover p-3 text-sm">
							<p className="flex items-center gap-2 text-muted-foreground">
								<span
									className={cn(
										"size-2.5 shrink-0 rounded-full",
										calendarColorClasses("cal-2").solid,
									)}
								/>
								Invitation from Tomas
							</p>
							<div className="space-y-1">
								<h3 className="font-semibold">{PICNIC.title}</h3>
								<p className="flex items-center gap-2">
									<Clock aria-hidden="true" className="size-4 text-faint" />
									{dayOf(PICNIC)}, {hoursOf(PICNIC)}
								</p>
								<p className="flex items-center gap-2 text-muted-foreground">
									<MapPin aria-hidden="true" className="size-4 text-faint" />
									{PICNIC.location}
								</p>
							</div>
							<CalendarClashStrip clashes={[]} />
							<p className="text-xs uppercase tracking-wider text-faint">
								{GUESTS[answer]}
							</p>
							{state === "not reached" && (
								<Notice
									title="Your answer didn't reach Google"
									action="Send again"
									onAction={() => setState("sending")}
								>
									Google didn't answer.
								</Notice>
							)}
							{state === "held" && (
								<Notice
									title="An earlier change of yours comes first"
									action="Open the event"
								/>
							)}
							{state !== "held" && (
								<div className="grid gap-2 border-t border-border pt-3">
									{answer === "noReply" ? (
										<>
											<div className="flex flex-wrap gap-2">
												{ANSWERS.map(({ rsvp, label }) => (
													<Button
														key={rsvp}
														variant={
															rsvp === "accepted" ? "default" : "secondary"
														}
														className={`${TOUCH} flex-1 desktop:flex-none`}
														onClick={() => {
															setAnswer(rsvp);
															setState("sending");
														}}
													>
														{label}
													</Button>
												))}
											</div>
											<p className="text-muted-foreground">
												Google tells Tomas your answer.
											</p>
											<Button
												variant="ghost"
												className={`${TOUCH} justify-self-start`}
											>
												Offer other times
											</Button>
											<Button
												variant="ghost"
												className={`${TOUCH} justify-self-start`}
											>
												<BellOff />
												Stop offering invitations from Tomas
											</Button>
										</>
									) : (
										<>
											<div className="flex items-center gap-3">
												<span>Your answer</span>
												<RsvpBadge rsvp={answer} />
												<Button
													variant="ghost"
													className={`${TOUCH} ml-auto`}
													onClick={() => setAnswer("noReply")}
												>
													Change
												</Button>
											</div>
											{answer === "declined" && (
												<Button
													variant="secondary"
													className={`${TOUCH} justify-self-start`}
												>
													Offer other times
												</Button>
											)}
											{state === "sending" && (
												<p className="flex items-center gap-2 text-muted-foreground">
													<Clock aria-hidden="true" className="size-4" />
													Not at Google yet. Remit is sending your answer.
												</p>
											)}
										</>
									)}
								</div>
							)}
						</section>
					)}
				</div>
			</SidePanel>
		</>
	);
}
