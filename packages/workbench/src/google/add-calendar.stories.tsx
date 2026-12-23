import type { Meta, StoryObj } from "@storybook/react-vite";
import { AddCalendar } from "./AddCalendar";
import { CalendarPage } from "./CalendarPage";
import { CHOIR, LUNCH, SWIMMING } from "./family";

const meta = {
	title: "Playground/Proposed/Google/Add calendar",
	tags: ["proposed"],
	component: CalendarPage,
	args: { events: [SWIMMING, LUNCH, CHOIR] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarPage>;
export default meta;

type Story = StoryObj<typeof meta>;

export const TheFirst: Story = {
	args: { connected: false, children: <AddCalendar /> },
};

export const Another: Story = {
	args: { children: <AddCalendar connected /> },
};

export const GoogleEvents: Story = {};

export const PhoneCalendars: Story = {
	args: { open: "calendars" },
	globals: { viewport: { value: "mobile", isRotated: false } },
};
