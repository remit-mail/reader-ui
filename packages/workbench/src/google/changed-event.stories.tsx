import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarPage } from "./CalendarPage";
import {
	bothChanged,
	type Change,
	cantTell,
	deletedAtGoogle,
	deletedHere,
	newNotReached,
	notReached,
	refused,
	repeating,
	waiting,
	waitingForSignIn,
} from "./changes";
import { CHOIR, LUNCH, PICNIC, SWIMMING } from "./family";

const meta = {
	title: "Playground/Proposed/Google/Opened event",
	tags: ["proposed"],
	component: CalendarPage,
	args: { events: [SWIMMING, LUNCH, CHOIR] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarPage>;
export default meta;

type Story = StoryObj<typeof meta>;

const opened = (change: Change): Story => ({
	args: { changes: [change], open: { eventId: change.event.id } },
});

export const OnItsWay = opened(waiting);

export const WaitsForSignIn: Story = {
	args: { ...opened(waitingForSignIn).args, signInEnded: true },
};

export const BothChanged = opened(bothChanged);

export const CannotTell = opened(cantTell);

export const RepeatingBothChanged = opened(repeating);

export const DeletedAtGoogle = opened(deletedAtGoogle);

export const DeletedHere = opened(deletedHere);

export const GoogleRefused = opened(refused);

export const NotReached = opened(notReached);

export const NewEventNotReached = opened(newNotReached);

export const SomebodyElsesEvent: Story = {
	args: { events: [SWIMMING, PICNIC], open: { eventId: "picnic" } },
};
