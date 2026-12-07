import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailboxIdFor, PERSONAL } from "@/mocks/story-frame/mail-world";
import { PARCEL_ROW, spamWorld } from "@/mocks/story-frame/spam-world";

const inbox = mailboxIdFor(PERSONAL, "Inbox");

const meta = {
	title: "Mail/Spam & rescue",
	component: AppStory,
	args: {
		url: `/mail/${inbox}/${PARCEL_ROW.threadId}/${PARCEL_ROW.messageId}`,
	},
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(spamWorld()) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

export const PhishingWarningAndVerdict: StoryObj<typeof meta> = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Phishing, suspected")).toBeVisible();
		await expect(
			await canvas.findByText(
				"Remit suspects this message impersonates someone",
			),
		).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Why" }));
		const verdict = await canvas.findByRole("region", { name: "Spam check" });
		await expect(
			within(verdict).getByText(
				"It was signed by a different domain than its sender.",
			),
		).toBeVisible();
	},
};
