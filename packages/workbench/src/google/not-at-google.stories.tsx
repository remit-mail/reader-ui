import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarPage } from "./CalendarPage";
import {
	deleteNotReached,
	newNotReached,
	notReached,
	refused,
} from "./changes";
import { CHOIR, LUNCH, SWIMMING } from "./family";
import { opened } from "./opened";

const meta = {
	title: "Playground/Proposed/Google/Not at Google",
	tags: ["proposed"],
	component: CalendarPage,
	args: { events: [SWIMMING, LUNCH, CHOIR] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarPage>;
export default meta;

type Story = StoryObj<typeof meta>;

export const GoogleRefused: Story = opened(refused);

export const NotReached: Story = opened(notReached);

export const NewEventNotReached: Story = opened(newNotReached);

export const DeleteNotReached: Story = opened(deleteNotReached);
