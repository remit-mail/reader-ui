import { BriefEmpty } from "@remit/ui";
import type { Decorator, Meta, StoryObj } from "@storybook/react";

/** A list pane's width, so the copy wraps the way it does in the app. */
const paneFrame: Decorator = (Story) => (
	<div className="h-screen w-full bg-surface">
		<div className="mx-auto h-full max-w-md border-x border-line">
			<Story />
		</div>
	</div>
);

const meta: Meta<typeof BriefEmpty> = {
	title: "Mail/Daily brief",
	component: BriefEmpty,
	parameters: { layout: "fullscreen" },
	decorators: [paneFrame],
};
export default meta;

type Story = StoryObj<typeof BriefEmpty>;

/**
 * The first sync is still running (#452). The list is empty because the mail
 * has not arrived yet, so the brief says that instead of congratulating the
 * user on an inbox it has never seen.
 */
export const Syncing: Story = {
	args: { sync: { synced: 812, total: 4210 } },
};
