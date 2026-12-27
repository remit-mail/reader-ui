import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import "./i18n";
import { OfflineStartupFailure } from "./OfflineProvider";

const meta = {
	title: "Playground/Shipped/Downloads/Startup failure",
	component: OfflineStartupFailure,
	args: {
		error: new Error(
			"Offline storage format changed. Remove downloads before continuing.",
		),
		onRemove: fn(async () => {}),
	},
} satisfies Meta<typeof OfflineStartupFailure>;
export default meta;
type Story = StoryObj<typeof meta>;
export const IncompatibleDownloads: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("alert")).toHaveTextContent(
			"Offline storage format changed.",
		);
		await expect(
			canvas.getByRole("link", { name: "Report an issue" }),
		).toBeVisible();
		await expect(args.onRemove).not.toHaveBeenCalled();
		await userEvent.click(
			canvas.getByRole("button", { name: "Remove downloads and reload" }),
		);
		await expect(args.onRemove).toHaveBeenCalledOnce();
	},
};

export const RemoveFailed: Story = {
	args: {
		onRemove: fn(async () => {
			throw new Error("Storage unavailable");
		}),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Remove downloads and reload" }),
		);
		await expect(
			await canvas.findByText("Downloads could not be removed. Try again."),
		).toBeVisible();
		await expect(canvas.getByRole("alert")).toHaveTextContent(
			"Storage unavailable",
		);
	},
};
