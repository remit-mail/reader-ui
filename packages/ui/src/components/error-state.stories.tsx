import type { Meta, StoryObj } from "@storybook/react-vite";
import { ErrorState } from "./ErrorState.js";

const meta = {
	title: "Feedback/ErrorState",
	component: ErrorState,
	parameters: { layout: "padded" },
	args: { error: new Error("The server answered 503 Service Unavailable.") },
} satisfies Meta<typeof ErrorState>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Content that failed to load, in place of the content. */
export const Block: Story = {};

/** The block with a way to try again. */
export const BlockWithRetry: Story = { args: { onRetry: () => undefined } };

/** A failure inside a form or a list, beside what still works. */
export const Inline: Story = {
	args: {
		variant: "inline",
		title: "Couldn't load the calendar",
		onRetry: () => undefined,
	},
};
