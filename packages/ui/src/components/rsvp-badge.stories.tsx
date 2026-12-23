import type { Meta, StoryObj } from "@storybook/react-vite";
import { RsvpBadge } from "./rsvp-badge.js";

/** The reply is words and a mark, never a colour on its own. */
const meta = {
	title: "Design System/Calendar/RsvpBadge",
	component: RsvpBadge,
	parameters: { layout: "padded" },
	args: { rsvp: "accepted" },
} satisfies Meta<typeof RsvpBadge>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Replies: Story = {
	render: () => (
		<div className="flex flex-col gap-2">
			<RsvpBadge rsvp="accepted" />
			<RsvpBadge rsvp="tentative" />
			<RsvpBadge rsvp="declined" />
			<RsvpBadge rsvp="noReply" />
		</div>
	),
};
