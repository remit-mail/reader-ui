import { NavSidebar } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react";
import { accounts } from "../sidebar/fixtures";

const meta: Meta<typeof NavSidebar> = {
	title: "Mail/Labels",
	component: NavSidebar,
	parameters: { layout: "fullscreen" },
	args: {
		accounts,
		inboxUnseen: 7,
		onSelectNav: () => undefined,
	},
	render: (args) => (
		<div className="h-screen w-64 border-r border-border">
			<NavSidebar {...args} />
		</div>
	),
};
export default meta;

type Story = StoryObj<typeof NavSidebar>;

export const LabelUnreadCounts: Story = {
	args: {
		selectedNavId: "personal-inbox",
		labels: [
			{ id: "label:priority", name: "Priority", color: "Red", unseen: 4 },
			{ id: "label:promoties", name: "Promoties", color: "Orange", unseen: 27 },
			{ id: "label:notifications", name: "Notifications", color: "Default" },
		],
	},
};
