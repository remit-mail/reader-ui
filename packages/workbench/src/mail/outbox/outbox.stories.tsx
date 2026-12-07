import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const meta = {
	title: "Mail/Outbox",
	component: AppStory,
	args: { url: "/mail/outbox" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const AllStatuses: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Design review notes")).toBeVisible();
		for (const subject of [
			"Re: Q3 planning",
			"Weekly update",
			"Signed lease",
			"Re: contract",
		]) {
			await expect(canvas.getByText(subject)).toBeVisible();
		}
		for (const error of [
			"Sent, but not filed: this account has no Sent folder",
			"SMTP connection timed out",
			"No SMTP server configured for this account",
		]) {
			await expect(canvas.getByText(error, { exact: false })).toBeVisible();
		}
		await expect(canvas.queryByText("Invoice #1042")).toBeNull();

		const row = canvas.getByRole("button", {
			name: /Signed lease/,
		}).parentElement;
		if (!row) throw new Error("Missing unfiled Outbox row");
		// Wait for the composer chunk so draft assertions wait only for the UI.
		await import("@remit/ui/rich-text");
		await userEvent.click(
			within(row).getByRole("button", { name: "Edit as draft" }),
		);

		const page = within(document.body);
		const draftLoaded = { timeout: 5000 };
		const subject = await page.findByDisplayValue(
			"Signed lease",
			{},
			draftLoaded,
		);
		await expect(subject).toBe(page.getByPlaceholderText("Subject"));
		await expect(subject).toBeVisible();
		await waitFor(async () => {
			const body = page.getByRole("textbox", { name: "Message body" });
			await expect(body).toBeVisible();
			await expect(body).toHaveValue("Signed and attached.");
		}, draftLoaded);
	},
};

export const Phone: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Design review notes")).toBeVisible();
	},
};

export const Empty: Story = {
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ outbox: [] })) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("No outbox messages")).toBeVisible();
	},
};
