import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";
import { spamWorld } from "../../mocks/story-frame/spam-world";

const meta = {
	title: "Playground/Shipped/Settings/Spam",
	component: AppStory,
	args: { url: "/settings/spam" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(spamWorld()) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Thirty days of verdicts and the settings in effect. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Reached Spam 7 · Warned 5"),
		).toBeVisible();
		await expect(await canvas.findByText("0.85")).toBeVisible();
		await expect(
			await canvas.findByRole("link", {
				name: "Your parcel could not be delivered",
			}),
		).toBeVisible();
		await expect(
			canvas.getByRole("link", { name: "Only today: 80% off everything" }),
		).toBeVisible();
		await expect(
			canvas.getByRole("link", { name: "You have won a holiday" }),
		).toBeVisible();
	},
};

/** On a phone each flagged message is one card, and nothing scrolls sideways. */
export const FlaggedOnPhone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const subject = await canvas.findByRole("link", {
			name: "Your parcel could not be delivered",
		});
		const card = subject.closest("tr");
		const frame = subject.closest("table")?.parentElement;
		if (!card || !frame) throw new Error("the flagged mail is not listed");

		const sender = within(card).getByText("Northwind Parcels");
		const action = within(card).getByText("Warned");
		const { bottom } = subject.getBoundingClientRect();
		await expect(sender.getBoundingClientRect().top).toBeGreaterThan(bottom);
		await expect(action.getBoundingClientRect().top).toBeGreaterThan(
			sender.getBoundingClientRect().top,
		);
		await expect(frame.scrollWidth).toBe(frame.clientWidth);
		const { left, right } = frame.getBoundingClientRect();
		await expect(left).toBeGreaterThanOrEqual(0);
		await expect(right).toBeLessThanOrEqual(window.innerWidth);
	},
};

/** A per-label change saves at once. */
export const WarnOnly: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const group = await canvas.findByRole("tablist", {
			name: "Spam label",
		});
		const warnOnly = within(group).getByRole("tab", { name: "Warn only" });
		await userEvent.click(warnOnly);
		await waitFor(() =>
			expect(warnOnly).toHaveAttribute("aria-selected", "true"),
		);
	},
};

/** Nothing checked yet: no chart of zeros, no empty table. */
export const NothingChecked: Story = {
	parameters: { msw: { handlers: mailHandlers(mailWorld()) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Remit has not checked any mail yet"),
		).toBeVisible();
		await expect(await canvas.findByText("Nothing flagged yet.")).toBeVisible();
	},
};

/** The counts fail on their own; the other sections keep working. */
export const LoadError: Story = {
	parameters: {
		msw: {
			handlers: [
				http.get("/api/classification-stats", () =>
					HttpResponse.json(
						{ code: "invalid_request", message: "since is out of range" },
						{ status: 400 },
					),
				),
				...mailHandlers(spamWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Couldn't count the last 30 days"),
		).toBeVisible();
		await expect(await canvas.findByText("0.85")).toBeVisible();
	},
};
