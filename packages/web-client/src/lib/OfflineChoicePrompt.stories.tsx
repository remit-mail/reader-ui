import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import "./i18n";
import { OfflineChoicePrompt } from "./OfflineProvider";

const meta = {
	title: "Playground/Shipped/Downloads/Offline choice",
	component: OfflineChoicePrompt,
	args: { onChoose: fn() },
} satisfies Meta<typeof OfflineChoicePrompt>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ask: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement.ownerDocument.body);
		await expect(
			canvas.getByText(
				"Do you want Remit to make your email available offline?",
			),
		).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Yes" }));
		await expect(args.onChoose).toHaveBeenCalledWith("yes");
	},
};

export const Decline: Story = {
	play: async ({ canvasElement, args }) => {
		await userEvent.click(
			within(canvasElement.ownerDocument.body).getByRole("button", {
				name: "No",
			}),
		);
		await expect(args.onChoose).toHaveBeenCalledWith("no");
	},
};
