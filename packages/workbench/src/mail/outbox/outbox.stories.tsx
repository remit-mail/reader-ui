import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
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

const expectRowLabel = async (
	canvas: ReturnType<typeof within>,
	subject: RegExp,
	label: string,
) => {
	const row = await canvas.findByRole("button", { name: subject });
	await expect(within(row).getByText(label)).toBeVisible();
};

export const AllStatuses: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Design review notes")).toBeVisible();
		for (const subject of [
			"Re: Q3 planning",
			"Weekly update",
			"Signed lease",
			"Moving date",
			"Re: contract",
		]) {
			await expect(canvas.getByText(subject)).toBeVisible();
		}
		for (const error of [
			"Sent, but not filed: this account has no Sent folder",
			"Sending stopped before the result was stored",
			"SMTP connection timed out",
			"No SMTP server configured for this account",
		]) {
			await expect(canvas.getByText(error, { exact: false })).toBeVisible();
		}
		await expect(canvas.queryByText("Invoice #1042")).toBeNull();
		await expectRowLabel(canvas, /Signed lease/, "Sent, not filed");
		await expectRowLabel(canvas, /Moving date/, "May have been sent");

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
		await expectRowLabel(canvas, /Signed lease/, "Sent, not filed");
		await expectRowLabel(canvas, /Moving date/, "May have been sent");
	},
};

/** The opened message says the same as its row, with the whole reason. */
export const PhoneMayHaveBeenSent: Story = {
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: /Moving date/ }),
		);
		await expect(
			await canvas.findByRole("heading", { name: "Moving date" }),
		).toBeVisible();
		await expect(canvas.getByText("May have been sent")).toBeVisible();
		await expect(
			canvas.getByText("Check with the recipient", { exact: false }),
		).toBeVisible();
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

/** Nobody knows what the outbox holds, so it doesn't say that it is empty. */
export const PhoneFailed: Story = {
	name: "Phone, failed",
	globals: { viewport: { value: "mobile", isRotated: false } },
	parameters: {
		msw: {
			handlers: [
				http.get("/api/outbox", () =>
					HttpResponse.json({ message: "Down" }, { status: 500 }),
				),
				...mailHandlers(mailWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Couldn't load messages"),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
		await expect(canvas.queryByText("No outbox messages")).toBeNull();
	},
};
