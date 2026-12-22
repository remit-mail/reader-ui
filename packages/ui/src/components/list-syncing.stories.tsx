import type { Decorator, Meta, StoryObj } from "@storybook/react";
import { ListSyncing } from "./list-syncing.js";

/** A list pane's width, so the copy wraps the way it does in the app. */
const paneFrame: Decorator = (Story) => (
	<div className="h-screen w-full bg-surface">
		<div className="h-full max-w-md border-r border-line">
			<Story />
		</div>
	</div>
);

const meta: Meta<typeof ListSyncing> = {
	title: "Design System/Mail/ListSyncing",
	component: ListSyncing,
	parameters: { layout: "fullscreen" },
	decorators: [paneFrame],
};
export default meta;

type Story = StoryObj<typeof ListSyncing>;

export const Counted: Story = { args: { sync: { synced: 812, total: 4210 } } };

/** The first seconds, before the server has counted the mailbox. */
export const NotCountedYet: Story = {
	args: { sync: { synced: 0, total: 0 } },
};
