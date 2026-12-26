import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	MessageListLoading,
	MessageListOffline,
} from "./message-list-state.js";
import { NoThreadSelected } from "./no-thread-selected.js";

/** What a pane shows before it has anything: loading, and nothing chosen. */
const meta: Meta = {
	title: "Design System/Feedback/Empty and loading",
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story) => (
			<div className="h-dvh bg-background">
				<Story />
			</div>
		),
	],
};
export default meta;

type Story = StoryObj;

export const NothingOpen: Story = { render: () => <NoThreadSelected /> };

export const ListLoading: Story = { render: () => <MessageListLoading /> };

export const ListLoadingDark: Story = {
	...ListLoading,
	parameters: { theme: "dark" },
};

export const ListOffline: Story = { render: () => <MessageListOffline /> };
