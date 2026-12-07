import type { Meta, StoryObj } from "@storybook/react-vite";
import { Inbox } from "../icons.js";
import { EmptyState } from "./EmptyState.js";

const meta = {
	title: "Feedback/EmptyState",
	component: EmptyState,
	parameters: { layout: "padded" },
	args: { message: "This message has been deleted" },
} satisfies Meta<typeof EmptyState>;
export default meta;

type Story = StoryObj<typeof meta>;

/** A place with nothing in it, said in one line. */
export const Default: Story = {};

/** The same, with an icon above the line. */
export const WithIcon: Story = {
	args: { message: "No messages", icon: <Inbox className="size-8" /> },
};
