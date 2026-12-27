import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { CalendarInviteCard } from "./calendar-invite-card.js";
import type {
	CalendarClash,
	CalendarClashCheck,
	CalendarInvite,
	RsvpState,
} from "./calendar-types.js";
import {
	dentistClash,
	kickoffInvite,
} from "./intelligence-calendar-fixtures.js";

/**
 * The invitation as the thing it is, rather than an attachment nobody opens.
 * What saying yes runs into is stated above the button, and the card says the
 * organiser hears nothing — this plan sends no reply at all.
 */
const meta: Meta<typeof CalendarInviteCard> = {
	title: "Design System/Calendar/Invite card",
	component: CalendarInviteCard,
	parameters: { layout: "padded" },
	decorators: [
		(Story) => (
			<div className="max-w-md">
				<Story />
			</div>
		),
	],
};
export default meta;

type Story = StoryObj<typeof CalendarInviteCard>;

const inert = {
	onAdd: () => undefined,
	onTentative: () => undefined,
	onDecline: () => undefined,
	onReopen: () => undefined,
	onOfferOtherTimes: () => undefined,
	onCheckAgain: () => undefined,
};

const base = {
	invite: kickoffInvite,
	whenText: "Thursday 11 June, 14:00 – 15:00",
	calendarName: "Work",
	color: "cal-2",
	clashes: dentistClash,
	rsvp: "noReply",
	...inert,
} as const;

const superseded: CalendarInvite = {
	...kickoffInvite,
	state: "superseded",
	sequence: 1,
	evidence: "invite.ics · METHOD:REQUEST · SEQUENCE:1",
};

const cancelled: CalendarInvite = {
	...kickoffInvite,
	state: "cancelled",
	sequence: 2,
	evidence: "cancel.ics · METHOD:CANCEL · STATUS:CANCELLED",
};

/** The clash stated before the answer, which is the whole point of the card. */
export const WithAClash: Story = {
	args: base,
};

/** The same invitation on an empty afternoon. Silence would read as unchecked. */
export const NothingBooked: Story = {
	args: { ...base, clashes: [] },
};

/** The calendars are still being read, so the card can't say yet what it costs. */
export const ReadingTheCalendars: Story = {
	args: { ...base, clashes: "reading" },
};

/** An answer is on its way, so the buttons wait and the card says why. */
export const Saving: Story = {
	args: { ...base, busy: true },
};

/** The calendars couldn't be checked, so the card doesn't call the time free. */
export const CouldNotCheck: Story = {
	args: { ...base, clashes: "failed" },
};

const busy = (hours: string): CalendarClash => ({
	id: hours,
	label: `Busy ${hours}`,
});

const morning = [
	"09:00 – 09:30",
	"10:00 – 10:30",
	"11:00 – 11:30",
	"12:00 – 12:30",
].map(busy);

/** More than a line holds: the sentence counts them, and the day lists them. */
export const SeveralClashes: Story = {
	args: { ...base, clashes: morning },
};

const costs: Record<string, CalendarClashCheck> = {
	Reading: "reading",
	Failed: "failed",
	Free: [],
	One: [busy("14:00 – 15:00")],
	Several: morning,
	"Long title": [
		busy("14:00 – 15:00, a yearly review with every team of the company"),
	],
};

/**
 * What it costs can come in while somebody is about to answer. Whatever that is,
 * at a phone's width and in the panel, every button stays where it was.
 */
export const KeepsItsButtonsInPlace: Story = {
	tags: ["!dev"],
	render: () => {
		const [cost, setCost] = useState("Reading");
		return (
			<>
				{Object.keys(costs).map((name) => (
					<button key={name} type="button" onClick={() => setCost(name)}>
						{name}
					</button>
				))}
				{["w-72", "w-88"].map((width) => (
					<div key={width} className={width} data-testid="card">
						<CalendarInviteCard {...base} clashes={costs[cost]} />
					</div>
				))}
			</>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const places = () =>
			canvas
				.getAllByTestId("card")
				.flatMap((card) => within(card).getAllByRole("button"))
				.filter((button) => button.textContent !== "Try again")
				.map((button) => button.getBoundingClientRect().top);
		const before = places();
		for (const name of Object.keys(costs)) {
			await userEvent.click(canvas.getByRole("button", { name }));
			await expect(places()).toEqual(before);
		}
	},
};

/** Answered. The card keeps saying the organiser was never told. */
export const AlreadyOnTheCalendar: Story = {
	args: { ...base, rsvp: "accepted" },
};

/** Answered maybe. On the calendar as tentative, and the organiser was not told. */
export const AnsweredMaybe: Story = {
	args: { ...base, rsvp: "tentative" },
};

/** Declined, with the way back to offering other times still open. */
export const Declined: Story = {
	args: { ...base, rsvp: "declined" },
};

/** Declined, and the calendars couldn't be checked, so no other times yet. */
export const DeclinedCouldNotCheck: Story = {
	args: { ...base, rsvp: "declined", clashes: "failed" },
};

/** Answered, then the organiser's cancellation was answered into the same event, so this one offers no Change. */
export const AnsweredThenCancelled: Story = {
	args: { ...base, rsvp: "accepted", onReopen: undefined },
};

/** Dismissed without an answer. Change brings the answers back. */
export const Dismissed: Story = {
	args: {
		...base,
		invite: { ...kickoffInvite, state: "dismissed" },
	},
};

/** A later message carried a higher SEQUENCE, so this one is not the question. */
export const OvertakenByANewerRevision: Story = {
	args: { ...base, invite: superseded, onOpenNewer: () => undefined },
};

/** Cancelled, and still on the calendar until the reader takes it off. */
export const Cancelled: Story = {
	args: {
		...base,
		invite: cancelled,
		rsvp: "accepted",
		onRemove: () => undefined,
	},
};

/** Thumb-sized targets, wrapped so three answers fit a phone. */
export const Touch: Story = {
	args: { ...base, touch: true },
};

/**
 * The card answering for real, so the review is a click-through. Every answer,
 * dismissing included, offers Change, which asks again. An answered card says
 * nothing about the time, and its buttons stand where the others stood.
 */
export const Answering: Story = {
	render: () => {
		const [rsvp, setRsvp] = useState<RsvpState>("noReply");
		const [dismissed, setDismissed] = useState(false);
		return (
			<CalendarInviteCard
				{...base}
				invite={{
					...kickoffInvite,
					state: dismissed ? "dismissed" : "pending",
				}}
				rsvp={rsvp}
				onAdd={() => setRsvp("accepted")}
				onTentative={() => setRsvp("tentative")}
				onDecline={() => setRsvp("declined")}
				mute={{ sender: "Priya Natarajan", onMute: () => setDismissed(true) }}
				onReopen={() => {
					setRsvp("noReply");
					setDismissed(false);
				}}
			/>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const top = (name: string) =>
			canvas.getByRole("button", { name }).getBoundingClientRect().top;
		const answers = top("Add to calendar");
		for (const answer of [
			"Add to calendar",
			"Maybe",
			"Decline",
			"Stop offering invitations from Priya Natarajan",
		]) {
			await userEvent.click(canvas.getByRole("button", { name: answer }));
			await expect(canvas.queryByText(/booked|clashes/)).toBeNull();
			await expect(top("Change")).toBe(answers);
			await userEvent.click(canvas.getByRole("button", { name: "Change" }));
			await expect(top("Add to calendar")).toBe(answers);
		}
	},
};
