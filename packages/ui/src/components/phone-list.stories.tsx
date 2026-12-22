import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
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

/** 65% of the screen: what is opened most, within the thumb's reach. */
export const HalfOpen: Story = { args: { drawerOpen: true } };

/** The same list after one more swipe up, or a tap on the handle. */
export const FullyOpen: Story = {
	args: { drawerOpen: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		const drawer = await page.findByRole("dialog", { name: "Folders" });
		await userEvent.click(
			within(drawer).getByRole("button", { name: "Change height" }),
		);
		await waitFor(() =>
			expect(
				within(drawer).getByRole("tab", { name: "Studio" }),
			).toBeInTheDocument(),
		);
	},
};

/** In a folder of the second account, whose folders then show. */
export const InsideAFolder: Story = {
	args: { drawerOpen: true, navId: "studio/Clients/Lantern festival" },
	play: FullyOpen.play,
};
