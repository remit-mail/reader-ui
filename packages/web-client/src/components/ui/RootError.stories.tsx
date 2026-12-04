import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { ApiError } from "../../lib/api";
import { reportSignedOut, resetSignedOut } from "../../lib/signed-out";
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
	beforeEach: () => resetSignedOut,
} satisfies Meta<typeof RootErrorComponent>;
export default meta;

type Story = StoryObj<typeof meta>;

/** A 401 while the session check runs or renews: the retry stays on screen. */
export const SessionRefused: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
		await expect(canvas.queryByRole("alertdialog")).toBeNull();
	},
};

/** The check refused and renewal failed: the notice opens over the retry. */
export const RenewalFailed: Story = {
	beforeEach: () => {
		reportSignedOut();
		return resetSignedOut;
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement.ownerDocument.body);
		await expect(await canvas.findByRole("alertdialog")).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Retry" }),
		).toBeInTheDocument();
	},
};
