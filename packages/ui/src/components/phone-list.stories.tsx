import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { PhoneDemo } from "./phone-demo.js";

const meta: Meta<typeof PhoneDemo> = {
	title: "Playground/Proposed/Phone view/1 List and folders",
	component: PhoneDemo,
	tags: ["proposed"],
	globals: { viewport: { value: "mobile" } },
};
export default meta;
type Story = StoryObj<typeof PhoneDemo>;

/** The bar on a list. Swipe up on the bar, or tap Folders. */
export const Closed: Story = {};

/** At most 65% of the screen, and always at the top of its list. */
export const Open: Story = { args: { drawerOpen: true } };

/** Further down the same list: the open account and all its folders. */
export const OpenScrolled: Story = {
	args: { drawerOpen: true, navId: "personal/Family/School" },
	play: async ({ canvasElement }) => {
		const drawer = await within(canvasElement).findByRole("dialog", {
			name: "Folders",
		});
		const account = within(drawer).getByRole("button", { name: "Personal" });
		account.scrollIntoView();
		await expect(account).toHaveAttribute("aria-expanded", "true");
	},
};

/** The other account opens in place, and this one becomes its one row. */
export const OtherAccount: Story = {
	args: { drawerOpen: true },
	play: async ({ canvasElement }) => {
		const drawer = await within(canvasElement).findByRole("dialog", {
			name: "Folders",
		});
		const studio = within(drawer).getByRole("button", { name: "Studio" });
		await userEvent.click(studio);
		await expect(
			within(drawer).getByRole("button", { name: "Personal" }),
		).toHaveAttribute("aria-expanded", "false");
		within(drawer).getByRole("button", { name: "Personal" }).scrollIntoView();
	},
};
