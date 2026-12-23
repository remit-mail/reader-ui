import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";

const meta = {
	title: "Playground/Shipped/Settings/Appearance",
	component: AppStory,
	args: { url: "/settings/appearance" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Appearance: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const density = await canvas.findByRole("tablist", { name: "Density" });
		await expect(
			within(density).getByRole("tab", { name: "Comfortable" }),
		).toHaveAttribute("aria-selected", "true");
		const theme = canvas.getByRole("tablist", { name: "Theme" });
		await expect(within(theme).getAllByRole("tab")).toHaveLength(3);
		await expect(
			canvas.getByText(/System default follows your OS preference/),
		).toBeVisible();
	},
};

/** The mail list on a phone has one density, so there is nothing to choose. */
export const Phone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("tablist", { name: "Theme" }),
		).toBeVisible();
		await expect(canvas.queryByRole("tablist", { name: "Density" })).toBeNull();
	},
};
