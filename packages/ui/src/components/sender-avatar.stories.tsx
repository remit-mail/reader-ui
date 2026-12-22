import type { Meta, StoryObj } from "@storybook/react-vite";
import { SenderAvatar } from "./sender-avatar.js";

const meta: Meta<typeof SenderAvatar> = {
	title: "Design System/Mail/SenderAvatar",
	component: SenderAvatar,
};
export default meta;

type Story = StoryObj<typeof SenderAvatar>;

export const Initials: Story = {
	render: () => (
		<div className="flex items-center gap-4 p-4">
			<SenderAvatar name="Alice Tan" />
			<SenderAvatar name="Billing" />
			<SenderAvatar name="" />
		</div>
	),
};
