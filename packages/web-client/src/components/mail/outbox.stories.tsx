import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";

const meta = {
	title: "Playground/Shipped/Mail/Outbox",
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
		await userEvent.click(
			within(row).getByRole("button", { name: "Edit as draft" }),
		);

		const page = within(document.body);
		const subject = await page.findByPlaceholderText("Subject");
		await expect(subject).toBeVisible();
		await waitFor(() => expect(subject).toHaveValue("Signed lease"));
		const body = await page.findByRole("textbox", { name: "Message body" });
		await expect(body).toBeVisible();
		await expect(body).toHaveValue("Signed and attached.");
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
