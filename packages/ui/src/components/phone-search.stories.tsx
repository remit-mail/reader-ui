import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { PhoneDemo } from "./phone-demo.js";

const meta: Meta<typeof PhoneDemo> = {
	title: "Playground/Proposed/Phone view/4 Search and moving",
	component: PhoneDemo,
	tags: ["proposed"],
	globals: { viewport: { value: "mobile" } },
};
export default meta;
type Story = StoryObj<typeof PhoneDemo>;

/** Search opens with the keyboard up and the last searches in view. */
export const Search: Story = { args: { query: "" } };

/** What is typed shows in bold, and each email says which folder it is in. */
export const SearchResults: Story = { args: { query: "book" } };

/** One tap on a folder moves the email, and the list offers Undo. */
export const MoveToFolder: Story = {
	args: { mailId: "mail-1", moving: true },
};

/** Typing narrows the folders. */
export const FindAFolder: Story = {
	args: { mailId: "mail-1", moving: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.type(
			await page.findByRole("searchbox", { name: "Find or make a folder" }),
			"school",
		);
	},
};

/** A name that isn't there yet offers a new folder, and the email goes in. */
export const NewFolder: Story = {
	args: { mailId: "mail-1", moving: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.type(
			await page.findByRole("searchbox", { name: "Find or make a folder" }),
			"Seedlings",
		);
		await expect(
			page.getByRole("button", { name: "New folder “Seedlings”" }),
		).toBeVisible();
	},
};
