import { RescueBanner } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta: Meta<typeof RescueBanner> = {
	title: "Mail/Spam & rescue",
	component: RescueBanner,
	parameters: { layout: "padded" },
	args: { onReview: () => {} },
	decorators: [
		(Story) => (
			<div className="mx-auto max-w-md">
				<Story />
			</div>
		),
	],
};
export default meta;

type Story = StoryObj<typeof RescueBanner>;

export const Several: Story = {
	args: { count: 5 },
};
