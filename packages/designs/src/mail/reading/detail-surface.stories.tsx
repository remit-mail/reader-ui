import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	composeWorld,
	INBOX,
	messageUrl,
} from "@/mocks/story-frame/compose-world";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
import { notSent, oneOfEach } from "@/mocks/story-frame/outbox-mails";

const world = composeWorld();

const meta = {
	title: "Mail/Reading",
	component: AppStory,
	args: { url: "/mail/inbox" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const composeAndSearch = async () => {
	await userEvent.click(await page().findByRole("button", { name: "Compose" }));
	await expect(await page().findByLabelText("To:")).toBeVisible();
	const search = page().getByLabelText("Search mail");
	await userEvent.type(search, "invoice");
	await expect(search).toHaveFocus();
	await expect(page().getAllByLabelText("To:")).toHaveLength(1);
};

export const ComposeOverTheInbox: Story = {
	tags: ["!dev"],
	play: async () => {
		await page().findByText("Q3 planning");
		await composeAndSearch();
	},
};

export const ComposeOverStarred: Story = {
	tags: ["!dev"],
	args: { url: "/mail/flagged" },
	play: async () => {
		await page().findByText("Invoice #1042");
		await composeAndSearch();
		await expect(await page().findByText("Invoice #1042")).toBeVisible();
	},
};

export const ComposeOverAFolder: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}` },
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Compose" }));
		await expect(await page().findByLabelText("To:")).toBeVisible();
		await expect(page().getByText("Q3 planning")).toBeVisible();
	},
};

export const ComposeOnThePhone: Story = {
	tags: ["!dev"],
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "New message" }));
		const sheet = await page().findByRole("dialog");
		await expect(within(sheet).getByLabelText("To:")).toBeVisible();
	},
};

export const EditADraftFromTheOutbox: Story = {
	tags: ["!dev"],
	args: { url: `/mail/outbox/draft/${notSent.outboxMessageId}` },
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ outbox: oneOfEach })) },
	},
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Edit as draft" }),
		);
		const field = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(field).toHaveValue("Design review notes"));
		await expect(page().getByText("Signed lease")).toBeVisible();
	},
};

export const ReplyUnderTheMessage: Story = {
	args: { url: messageUrl("q3-planning") },
	play: async () => {
		await page().findByRole("heading", { level: 1, name: "Q3 planning" });
		await userEvent.click(page().getByRole("button", { name: "Reply" }));

		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue("Re: Q3 planning"));
		await expect(page().getByTestId("conversation-messages")).toBeVisible();

		const search = page().getByLabelText("Search mail");
		await userEvent.type(search, "invoice");
		await expect(search).toHaveFocus();
		await expect(page().getAllByLabelText("To:")).toHaveLength(1);
		await expect(subject).toHaveValue("Re: Q3 planning");
		await expect(page().getByTestId("conversation-messages")).toBeVisible();
	},
};
