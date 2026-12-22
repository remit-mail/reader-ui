import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PhoneDemo } from "./phone-demo.js";

const meta: Meta<typeof PhoneDemo> = {
	title: "Playground/Proposed/Phone view/2 Open email",
	component: PhoneDemo,
	tags: ["proposed"],
	globals: { viewport: { value: "mobile" } },
	args: { mailId: "mail-1" },
};
export default meta;
type Story = StoryObj<typeof PhoneDemo>;

/** One email. The bar acts on it. */
export const ShortEmail: Story = {};

/** What else can be done with it, on one screen without scrolling. */
export const More: Story = { args: { drawerOpen: true } };

/** Three emails, two of them open, each with a More of its own. */
export const Conversation: Story = { args: { mailId: "mail-3" } };

/** The older email's More also holds what the bar does for the newest. */
export const MoreForAnOlderEmail: Story = {
	args: { mailId: "mail-3" },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.click(
			await page.findByRole("button", {
				name: "More for the email from Print shop",
			}),
		);
		const drawer = await page.findByRole("dialog", {
			name: "Email from Print shop",
		});
		await expect(
			within(drawer).getByRole("button", { name: "Move to Trash" }),
		).toBeVisible();
	},
};

/** Trash erases, after a question, so its button says Delete. */
export const InTrash: Story = { args: { navId: "personal/Trash" } };

/** Archive stays in its place, off, and says why. */
export const InArchive: Story = {
	args: { navId: "personal/Archive" },
	play: async ({ canvasElement }) => {
		await waitFor(() =>
			expect(
				within(canvasElement).getByRole("button", { name: "Archived" }),
			).toHaveAttribute("aria-disabled", "true"),
		);
	},
};
