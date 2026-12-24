import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { ApiError } from "../../lib/api";
import { RootErrorComponent } from "./RootError";

const meta = {
	title: "Playground/Shipped/App/RootError",
	component: RootErrorComponent,
	parameters: { layout: "fullscreen" },
	args: {
		error: new ApiError("Unauthorized", 401),
		reset: fn(),
		info: undefined,
	},
} satisfies Meta<typeof RootErrorComponent>;
export default meta;

type Story = StoryObj<typeof meta>;

/** A 401 while the session check runs or renews: the ways out stay on screen. */
export const SessionRefused: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
		await expect(
			canvas.getByRole("link", { name: "Go to inbox" }),
		).toBeVisible();
		await expect(canvas.queryByRole("alertdialog")).toBeNull();
	},
};
