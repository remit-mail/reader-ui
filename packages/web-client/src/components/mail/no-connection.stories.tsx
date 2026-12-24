import type { Meta, StoryObj } from "@storybook/react-vite";
import { onlineManager } from "@tanstack/react-query";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { composeWorld, threadUrl } from "../../mocks/story-frame/compose-world";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	PERSONAL,
} from "../../mocks/story-frame/mail-world";

const routeLoad = { timeout: 5000 };
const page = () => within(document.body);

/** The app opened without a connection, with no mail kept on the phone. */
const meta = {
	title: "Playground/Shipped/Mail/No connection",
	component: AppStory,
	beforeEach: () => {
		onlineManager.setOnline(false);
		return () => onlineManager.setOnline(true);
	},
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(mailWorld()) },
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await expect(
			await page().findByText("No connection", {}, routeLoad),
		).toBeVisible();
		await expect(page().queryByText(/^No (messages|matches)/)).toBeNull();
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Inbox: Story = { args: { url: "/mail/inbox" } };

export const Folder: Story = {
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Inbox")}` },
};

export const Starred: Story = { args: { url: "/mail/flagged" } };

export const Search: Story = { args: { url: "/mail/inbox?q=planning" } };

/** The rest of the conversation stays as it is. */
export const EarlierEmail: Story = {
	args: { url: threadUrl("venue", "venue-3") },
	parameters: { msw: { handlers: mailHandlers(composeWorld()) } },
	beforeEach: () => onlineManager.setOnline(true),
	play: async () => {
		const earlier = await page().findByText(/^The boathouse/, {}, routeLoad);
		await waitFor(
			() =>
				expect(document.querySelector(".message-body iframe")).toBeVisible(),
			routeLoad,
		);
		onlineManager.setOnline(false);
		await userEvent.click(earlier);
		await meta.play();
		await expect(document.querySelector(".message-body iframe")).toBeVisible();
	},
};

export const Desktop: Story = {
	...Inbox,
	globals: { viewport: { value: "desktop", isRotated: false } },
};

export const ComesBack: Story = {
	...Inbox,
	tags: ["!dev"],
	play: async () => {
		await meta.play();
		onlineManager.setOnline(true);
		await expect(
			await page().findByText("Q3 planning", {}, routeLoad),
		).toBeVisible();
		await expect(page().queryByText("No connection")).toBeNull();
	},
};
