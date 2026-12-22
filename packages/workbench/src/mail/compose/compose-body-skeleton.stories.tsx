import { ComposeBodySkeleton } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

const meta = {
	title: "Mail/Compose/Parts",
	component: ComposeBodySkeleton,
	decorators: [
		(Story) => (
			<div className="h-80 w-[560px] border border-border bg-background">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof ComposeBodySkeleton>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {
	tags: ["!dev"],
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByTestId("compose-body-skeleton"),
		).toBeVisible();
	},
};
