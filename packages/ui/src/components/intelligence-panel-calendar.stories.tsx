import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import type { RsvpState } from "./calendar-types.js";
import type { IntelligenceCalendarData } from "./intelligence-calendar.js";
import {
	airlineSender,
	cancelledInvite,
	flightConfirmation,
	inviteWithClash,
	inviteWithoutClash,
	nothingAboutTime,
	organiserSender,
	proseTimeThread,
	supersededInvite,
	thursdayProse,
} from "./intelligence-calendar-fixtures.js";
import type {
	IntelligenceData,
	IntelligenceTabId,
} from "./intelligence-panel.js";
import { IntelligencePanel } from "./intelligence-panel.js";

/**
 * Option B, re-shaped. The calendar is not a second page you go to; it is the
 * half of the info panel that answers what a message would cost. It is a tab
 * rather than a longer column because the panel already carries the sender, and
 * because the question only exists while a decision about time is open.
 *
 * The rule under every state here: nothing reaches the calendar unless a person
 * presses the button, and pressing it tells the organiser nothing. This plan
 * sends no reply, so the card says so where the press happens.
 */
const meta: Meta = {
	title: "Playground/Shipped/Mail/IntelligencePanel calendar tab",
	parameters: { layout: "centered" },
};
export default meta;

type Story = StoryObj;

/* ------------------------------------------------------------------ */
/* A panel that answers, so the review is a click-through not a picture */
/* ------------------------------------------------------------------ */

function PanelDemo({
	sender,
	calendar,
	initialTab = "calendar",
}: {
	sender: IntelligenceData;
	calendar: IntelligenceCalendarData;
	initialTab?: IntelligenceTabId;
}) {
	const [tab, setTab] = useState<IntelligenceTabId>(initialTab);
	const [rsvp, setRsvp] = useState<RsvpState>(
		calendar.invite?.rsvp ?? "noReply",
	);
	const [removed, setRemoved] = useState(false);
	const [dismissed, setDismissed] = useState(false);
	const [offering, setOffering] = useState(calendar.prose !== undefined);
	const [picked, setPicked] = useState<string[]>([]);
	const [dropped, setDropped] = useState<string[]>([]);
	const [selectedEventId, setSelectedEventId] = useState("");
	const [lastAction, setLastAction] = useState("");

	const prose = offering
		? {
				...(calendar.prose ?? thursdayProse),
				picked,
			}
		: undefined;

	const data: IntelligenceCalendarData = {
		...calendar,
		invite:
			calendar.invite && !removed
				? {
						...calendar.invite,
						invite: dismissed
							? { ...calendar.invite.invite, state: "dismissed" }
							: calendar.invite.invite,
						rsvp,
						sender: sender.sender.name,
					}
				: undefined,
		prose,
		suggestions: calendar.suggestions.filter(
			(entry) => !dropped.includes(entry.suggestion.id),
		),
	};

	return (
		<div className="flex h-full min-w-0 flex-col">
			<IntelligencePanel
				data={sender}
				calendar={{
					data,
					selectedEventId,
					actions: {
						onAddInvite: () => setRsvp("accepted"),
						onTentativeInvite:
							calendar.invite?.invite.state === "cancelled"
								? undefined
								: () => setRsvp("tentative"),
						onDeclineInvite: () => setRsvp("declined"),
						onReopenInvite:
							calendar.invite?.invite.state === "cancelled"
								? () => setRemoved(true)
								: () => {
										setRsvp("noReply");
										setDismissed(false);
									},
						onMuteInvite: () => setDismissed(true),
						onOfferOtherTimes: () => setOffering(true),
						onRemoveInvite: () => setRemoved(true),
						onOpenNewerInvite:
							calendar.invite?.invite.state === "superseded"
								? () =>
										setLastAction("opened the newer revision's conversation")
								: undefined,
						onToggleSlot: (slot) => {
							setPicked((prev) =>
								prev.includes(slot.startTime)
									? prev.filter((start) => start !== slot.startTime)
									: [...prev, slot.startTime],
							);
						},
						onReplyWithSlots: () =>
							setLastAction(
								`opened a reply holding ${(calendar.prose ?? thursdayProse).dayLabel}: ${picked.join(", ")}`,
							),
						onAddSuggestion: (id, timeZone) => {
							setDropped((prev) => [...prev, id]);
							setLastAction(
								timeZone === ""
									? `added ${id} to the calendar`
									: `added ${id} on ${timeZone}`,
							);
						},
						onDismissSuggestion: (id) => setDropped((prev) => [...prev, id]),
						onSelectEvent: setSelectedEventId,
					},
				}}
				tab={tab}
				onTabChange={setTab}
			/>
			{lastAction !== "" && (
				<p className="shrink-0 border-t border-border bg-muted px-3 py-2 text-xs text-faint">
					Prototype: {lastAction}
				</p>
			)}
		</div>
	);
}

const REPORT = "https://github.com/remit-mail/reader/issues/new";

function panel(
	sender: IntelligenceData,
	calendar: IntelligenceCalendarData,
	initialTab?: IntelligenceTabId,
): Story {
	return {
		render: () => (
			<div className="h-[860px] w-[480px] rounded-lg bg-card">
				<PanelDemo
					sender={sender}
					calendar={calendar}
					initialTab={initialTab}
				/>
			</div>
		),
	};
}

/* ------------------------------------------------------------------ */
/* The states the review is about                                      */
/* ------------------------------------------------------------------ */

/**
 * An invitation, and the thing every mail client leaves out. The clash is with
 * a dentist appointment on the personal account: two calendars, two accounts,
 * one afternoon, and it is stated above the button rather than discovered
 * after. The button reads "Add to calendar" because that is all pressing it
 * does — Priya learns nothing from it, and the card says so.
 */
export const InviteWithAClash = panel(organiserSender, inviteWithClash);

/**
 * The same card on a narrow phone. Every answer is a thumb's height and stays
 * inside the card, also with a long sender under "Stop offering invitations".
 */
export const InviteOnAPhone: Story = {
	globals: { viewport: { value: "mobileNarrow" } },
	parameters: { layout: "fullscreen" },
	render: () => (
		<PanelDemo
			sender={{
				...organiserSender,
				sender: {
					...organiserSender.sender,
					name: "events-and-registrations@conference-office.example",
				},
			}}
			calendar={inviteWithClash}
		/>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const add = canvas.getByRole("button", { name: "Add to calendar" });
		const card = add.closest("section .rounded-lg") as HTMLElement;
		const edge = card.getBoundingClientRect();
		for (const button of within(card).getAllByRole("button")) {
			const place = button.getBoundingClientRect();
			await expect(place.height).toBeGreaterThanOrEqual(44);
			await expect(place.left).toBeGreaterThanOrEqual(edge.left);
			await expect(place.right).toBeLessThanOrEqual(edge.right);
			await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
		}
	},
};

/**
 * An answer the server turned down. The card keeps its buttons and says why in
 * the place the press happened, so a refusal never reads as a dead button.
 */
export const AnswerRefused = panel(organiserSender, {
	...inviteWithClash,
	invite: inviteWithClash.invite && {
		...inviteWithClash.invite,
		failure:
			"Couldn't add this to your calendar: the calendar it was going into is gone. Try again, or answer from your calendar app.",
		reportHref: REPORT,
	},
});

/**
 * An answer on its way. The buttons wait for it rather than letting a second
 * press send a second request.
 */
export const AnswerInFlight = panel(organiserSender, {
	...inviteWithClash,
	invite: inviteWithClash.invite && { ...inviteWithClash.invite, busy: true },
});

/**
 * Declined, and said so. Nothing was written to a calendar and nothing was
 * sent to the organiser.
 */
export const Declined = panel(organiserSender, {
	...inviteWithClash,
	invite: inviteWithClash.invite && {
		...inviteWithClash.invite,
		rsvp: "declined",
	},
});

/**
 * Dismissed, or muted, without an answer. The card stays beside the message,
 * and Change brings the answers back.
 */
export const Dismissed = panel(organiserSender, {
	...inviteWithClash,
	invite: inviteWithClash.invite && {
		...inviteWithClash.invite,
		invite: { ...inviteWithClash.invite.invite, state: "dismissed" },
		clashes: [],
	},
});

/**
 * Answered maybe. The event is on the calendar as tentative, and the organiser
 * was not told.
 */
export const AnsweredMaybe = panel(organiserSender, {
	...inviteWithClash,
	invite: inviteWithClash.invite && {
		...inviteWithClash.invite,
		rsvp: "tentative",
	},
});

/**
 * No calendar to write to yet. Adding and maybe wait for one, with the way to make it;
 * declining and muting write nothing to a calendar and stay live.
 */
export const NoCalendarYet = panel(organiserSender, {
	...inviteWithClash,
	invite: inviteWithClash.invite && {
		...inviteWithClash.invite,
		addBlocked: (
			<>
				You have no calendar yet, so there is nowhere to add this.{" "}
				<a
					href="#calendars"
					className="font-medium text-primary hover:underline"
				>
					Create a calendar
				</a>
			</>
		),
	},
});

/**
 * The invitations in this message could not be read. The tab says so, with the
 * way to report it, rather than claiming the message says nothing about time.
 */
export const ReadFailure = panel(organiserSender, {
	...nothingAboutTime,
	failure:
		"Couldn't read the invitations in this message. Reopen it to try again.",
	reportHref: REPORT,
});

/**
 * The same invitation an hour later. Nothing is booked over it, and the panel
 * says that too — silence there would read as "not checked", which is the same
 * as not knowing.
 */
export const InviteWithNothingBooked = panel(
	organiserSender,
	inviteWithoutClash,
);

/**
 * A later message carried a higher SEQUENCE for the same UID. The stale one is
 * dimmed and its buttons are gone: answering a revision that has been replaced
 * puts the wrong hour on the calendar, so the card offers the newer one instead
 * of an answer, and pressing it opens the conversation that carries it.
 */
export const SupersededInvitation: Story = {
	...panel(organiserSender, supersededInvite),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Open the newer invitation" }),
		);
		await expect(
			canvas.getByText("Prototype: opened the newer revision's conversation"),
		).toBeVisible();
	},
};

/**
 * METHOD:CANCEL on something already accepted. Reader does not take it off by
 * itself: nothing leaves the calendar without a person saying so, for the same
 * reason nothing reaches it that way. Until then the event is still there and
 * the card says why.
 */
export const CancellationAwaitingYou = panel(organiserSender, cancelledInvite);

/**
 * A flight confirmation, read out of a machine-readable booking block rather
 * than an attached invitation. The airline printed 20:25 for the arrival and
 * never said whose clock; Lisbon runs an hour behind. Add stays refused until
 * someone picks one, because booking the wrong hour is worse than asking.
 */
export const FlightConfirmation = panel(airlineSender, flightConfirmation);

/**
 * "Can we do Thursday?" — three hours named in prose, each checked against the
 * day. Two are already booked and that is readable without leaving the message.
 * The half-hours under them go into the reply as plain text; ticking one books
 * nothing.
 */
export const ProseTimeThread = panel(organiserSender, proseTimeThread);

/**
 * A message with no time in it. The tab is still there — it is part of the
 * panel, not something that appears and disappears — and it says plainly that
 * there is nothing to decide rather than showing an empty frame.
 */
export const EmptyCalendarTab = panel(organiserSender, nothingAboutTime);

/**
 * The Sender tab, unchanged. Every section that was in the panel before is
 * where it was; the strip above it is the only thing that is new.
 */
export const SenderTabUnchanged = panel(
	organiserSender,
	inviteWithClash,
	"sender",
);
