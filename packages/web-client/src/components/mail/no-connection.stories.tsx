import type { Meta, StoryObj } from "@storybook/react-vite";
import { onlineManager } from "@tanstack/react-query";
import { expect, userEvent, within } from "storybook/test";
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
		await expect(
			page().queryByText(
				/^No (messages|matches|drafts|outbox|mail accounts|filters|labels)/,
			),
		).toBeNull();
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Inbox: Story = { args: { url: "/mail/inbox" } };

export const Folder: Story = {
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Inbox")}` },
};

export const Starred: Story = { args: { url: "/mail/flagged" } };

export const Outbox: Story = { args: { url: "/mail/outbox" } };

/** The drafts written in remit were read before the connection went. */
export const Drafts: Story = {
	args: { url: "/mail/inbox#nav" },
	beforeEach: () => onlineManager.setOnline(true),
	play: async () => {
		const folders = within(
			await page().findByRole("dialog", { name: "Folders" }, routeLoad),
		);
		const [drafts] = await folders.findAllByRole("link", { name: /^Drafts/ });
		onlineManager.setOnline(false);
		await userEvent.click(drafts);
		await meta.play();
		await expect(await page().findByText("Not yet sent (Remit)")).toBeVisible();
	},
};

export const Filters: Story = { args: { url: "/settings/filters" } };

/** The accounts were read before the connection went, their filters weren't. */
export const FiltersOfKnownAccounts: Story = {
	args: { url: "/settings/labels" },
	beforeEach: () => onlineManager.setOnline(true),
	play: async () => {
		await page().findAllByLabelText("Label name", {}, routeLoad);
		onlineManager.setOnline(false);
		await userEvent.click(
			page().getByRole("button", { name: "Open settings menu" }),
		);
		await userEvent.click(
			await page().findByRole("button", { name: "Filters" }),
		);
		await expect(
			(await page().findAllByText("No connection", {}, routeLoad))[0],
		).toBeVisible();
		await expect(page().queryByText(/^No filters/)).toBeNull();
	},
};

export const FolderRoles: Story = { args: { url: "/settings/folders" } };

export const Labels: Story = { args: { url: "/settings/labels" } };

export const Search: Story = { args: { url: "/mail/inbox?q=planning" } };

/** The rest of the conversation stays as it is. */
export const EarlierEmail: Story = {
	args: { url: threadUrl("venue", "venue-3") },
	parameters: { msw: { handlers: mailHandlers(composeWorld()) } },
	beforeEach: () => onlineManager.setOnline(true),
	play: async () => {
		const newest = /Shall I book it for the 14th/;
		// Its line in the closed card reads the same, and is there before the text.
		const itsText = { selector: ".message-body *" };
		await page().findByText(newest, itsText, routeLoad);
		onlineManager.setOnline(false);
		await userEvent.click(page().getByText(/^The boathouse/));
		await meta.play();
		await expect(page().getByText(newest, itsText)).toBeVisible();
	},
};

/** The sidebar doesn't know which accounts there are either. */
export const Desktop: Story = {
	...Inbox,
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async () => {
		const sidebar = within(
			await page().findByRole("navigation", { name: "Mailboxes" }, routeLoad),
		);
		await expect(await sidebar.findByText("No connection")).toBeVisible();
		await expect(sidebar.queryByText("No mail accounts configured")).toBeNull();
	},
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
