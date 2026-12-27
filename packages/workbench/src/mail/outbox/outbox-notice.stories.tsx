import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	calendarStoryData,
	STORY_WEEK,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
import {
	invitations,
	mayHaveBeenSent,
	notSent,
} from "@/mocks/story-frame/outbox-mails";

const withOutbox = (outbox: (typeof notSent)[]) => ({
	msw: {
		handlers: mailHandlers(mailWorld({ ...calendarStoryData, outbox })),
	},
});

/** What the app says on any screen about a mail that wasn't sent, or may have been. */
const meta = {
	title: "Mail/Outbox notice",
	component: AppStory,
	args: { url: "/mail/inbox" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const says = (title: string, detail: string): Story["play"] =>
	async function play() {
		await expect(await page().findByText(title)).toBeVisible();
		await expect(page().getByText(detail)).toBeVisible();
		await expect(page().queryByText("Report an issue")).toBeNull();
	};

export const NotSent: Story = {
	parameters: withOutbox([notSent]),
	play: says("Message not sent", '"Design review notes" to jonas@example.org'),
};

export const SeveralNotSent: Story = {
	parameters: withOutbox(invitations(notSent, 3)),
	play: says(
		"3 messages not sent",
		"To jonas@example.org, ada@example.org and amara@example.org",
	),
};

export const MayHaveBeenSent: Story = {
	parameters: withOutbox([mayHaveBeenSent]),
	play: says(
		"Message may have been sent",
		'"Signed lease" to amara@example.org +1',
	),
};

export const SeveralMayHaveBeenSent: Story = {
	parameters: withOutbox(invitations(mayHaveBeenSent, 2)),
	play: says(
		"2 messages may have been sent",
		"To jonas@example.org and ada@example.org",
	),
};

/** Not sent comes first, and the other one waits behind it. */
export const BothKinds: Story = {
	parameters: withOutbox([
		{
			...notSent,
			toAddresses: ["jonas@example.org", "ada@example.com"],
			bccAddresses: ["ken@example.org"],
		},
		mayHaveBeenSent,
	]),
	play: async () => {
		await expect(await page().findByText("Message not sent")).toBeVisible();
		await expect(page().getByText("1 more after this one")).toBeVisible();
	},
};

/** The button opens the mail. On a phone the list wasn't seen, so the other waits. */
export const PhoneOpensTheMessage: Story = {
	tags: ["!dev"],
	globals: { viewport: { value: "mobile", isRotated: false } },
	parameters: withOutbox([notSent, mayHaveBeenSent]),
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Open message" }),
		);
		await expect(
			await page().findByRole("heading", { name: "Design review notes" }),
		).toBeVisible();
		await expect(page().queryByText("Message may have been sent")).toBeNull();
		await userEvent.click(page().getByRole("button", { name: "Calendar" }));
		await expect(
			await page().findByText("Message may have been sent"),
		).toBeVisible();
	},
};

export const InvitationNotSent: Story = {
	args: { url: STORY_WEEK },
	parameters: withOutbox(invitations(notSent, 1)),
	play: says(
		"Message not sent",
		'"Invitation: Team lunch" to jonas@example.org',
	),
};

export const SevenInvitationsNotSent: Story = {
	args: { url: STORY_WEEK },
	parameters: withOutbox(invitations(notSent, 7)),
	play: says(
		"7 messages not sent",
		"To jonas@example.org, ada@example.org, amara@example.org and 4 more",
	),
};

export const InvitationMayHaveBeenSent: Story = {
	args: { url: STORY_WEEK },
	parameters: withOutbox(invitations(mayHaveBeenSent, 1)),
	play: says(
		"Message may have been sent",
		'"Invitation: Team lunch" to jonas@example.org',
	),
};

export const TwoInvitationsMayHaveBeenSent: Story = {
	args: { url: STORY_WEEK },
	parameters: withOutbox(invitations(mayHaveBeenSent, 2)),
	play: says(
		"2 messages may have been sent",
		"To jonas@example.org and ada@example.org",
	),
};
