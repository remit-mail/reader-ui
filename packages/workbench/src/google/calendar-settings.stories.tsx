import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarSettings } from "./CalendarSettings";

const meta = {
	title: "Playground/Proposed/Google/Choose calendars",
	tags: ["proposed"],
	component: CalendarSettings,
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarSettings>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Calendars: Story = {};

export const OneCannotBeRead: Story = { args: { unreadable: "school" } };

export const SignInEnded: Story = { args: { signInEnded: true } };
