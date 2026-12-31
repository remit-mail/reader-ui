import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { LIST_DENSITY_KEY } from "../../lib/density";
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

/** The choice reaches the list: a folder's rows are 32px high, not 72px. */
export const CompactInAFolder: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	beforeEach: () => () => localStorage.removeItem(LIST_DENSITY_KEY),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("tab", { name: "Compact" }));
		await userEvent.click(canvas.getByRole("button", { name: "Back to mail" }));
		const [inbox] = await canvas.findAllByRole("link", { name: /^Inbox/ });
		await userEvent.click(inbox);
		await waitFor(() => {
			const rows = canvasElement.querySelectorAll("[data-list-row]");
			expect(rows[0]?.getBoundingClientRect().height).toBe(32);
		});
	},
};

/** The mail list on a phone has one density, so there is nothing to choose. */
export const Phone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const theme = await canvas.findByRole("tablist", { name: "Theme" });
		for (const choice of within(theme).getAllByRole("tab"))
			await expect(
				choice.getBoundingClientRect().height,
			).toBeGreaterThanOrEqual(44);
		await expect(canvas.queryByRole("tablist", { name: "Density" })).toBeNull();
	},
};
