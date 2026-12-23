import type { Meta, StoryObj } from "@storybook/react-vite";
import { applyRequestHandlers } from "msw-storybook-addon";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	HOUR,
	mailboxIdFor,
	mailWorld,
	threadRow,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { makeLabel } from "../../test-support/fixtures";

const label = makeLabel({ labelId: "label-offsite", name: "Offsite" });

const seed = mailWorld();
const world = {
	...seed,
	labels: [label],
	threads: [
		...seed.threads.map((row) =>
			row.messageId === "msg-q3-planning" ? { ...row, labels: [label] } : row,
		),
		threadRow({
			id: "old-news",
			accountId: WORK,
			role: "Trash",
			fromName: "The Weekly",
			fromEmail: "digest@weekly.example",
			subject: "Last month in type systems",
			snippet: "Everything you have read already.",
			category: "newsletter",
			ago: 3 * HOUR,
		}),
	],
};

/**
 * Every list a row swipes in, and Trash, where none does. The published
 * Storybook's browser suite swipes them with a real finger.
 */
const meta = {
	title: "Mail/Row swipes in a list",
	component: AppStory,
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	// Built for each story, because it remembers what the last one moved.
	beforeEach: () =>
		applyRequestHandlers(mailHandlers(world, { remembersMoves: true })),
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const UnifiedInbox: Story = { args: { url: "/mail/inbox" } };
export const Folder: Story = {
	args: { url: `/mail/${mailboxIdFor(WORK, "Inbox")}` },
};
export const Starred: Story = { args: { url: "/mail/flagged" } };
export const Label: Story = {
	args: { url: `/mail/label/${label.labelId}` },
};
/** Gmail's Trash without the mail server's mark, which a search knows by its path. */
export const Search: Story = {
	args: { url: "/mail/inbox?q=planning" },
	beforeEach: () =>
		applyRequestHandlers(
			mailHandlers(
				{
					...world,
					mailboxes: world.mailboxes.map((mailbox) =>
						mailbox.mailboxId === mailboxIdFor(WORK, "Trash")
							? { ...mailbox, fullPath: "[Gmail]/Trash", specialUse: undefined }
							: mailbox,
					),
				},
				{ remembersMoves: true },
			),
		),
};
export const Trash: Story = {
	args: { url: `/mail/${mailboxIdFor(WORK, "Trash")}` },
};
