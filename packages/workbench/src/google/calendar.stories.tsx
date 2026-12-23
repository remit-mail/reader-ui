import type { Meta, StoryObj } from "@storybook/react-vite";
import { AddCalendar } from "./AddCalendar";
import { CalendarPage } from "./CalendarPage";
import { bothChanged, notReached, refused, waiting } from "./changes";
import { CHOIR, LUNCH, SWIMMING } from "./family";

const meta = {
	title: "Playground/Proposed/Google/Calendar",
	tags: ["proposed"],
	component: CalendarPage,
	args: { events: [SWIMMING, LUNCH, CHOIR] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarPage>;
export default meta;

type Story = StoryObj<typeof meta>;

export const AddTheFirst: Story = {
	args: { connected: false, children: <AddCalendar /> },
};

export const AddAnother: Story = {
	args: { children: <AddCalendar connected /> },
};

export const GoogleEvents: Story = {};

export const PhoneCalendars: Story = {
	args: { open: "calendars" },
	globals: { viewport: { value: "mobile", isRotated: false } },
};

export const ChangeOnItsWay: Story = { args: { changes: [waiting] } };

const three = [
	bothChanged,
	{ ...refused, event: LUNCH },
	{ ...notReached, event: CHOIR },
];

export const ThreeNeedAnAnswer: Story = { args: { changes: three } };

export const TheThree: Story = { args: { changes: three, open: "changes" } };

export const SignInEnded: Story = { args: { signInEnded: true } };
