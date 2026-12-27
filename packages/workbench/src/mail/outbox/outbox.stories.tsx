import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
import {
	invitations,
	mayHaveBeenSent,
	notSent,
	oneOfEach,
	sent,
	sentNotFiled,
} from "@/mocks/story-frame/outbox-mails";

const withOutbox = (outbox: typeof oneOfEach) => ({
	msw: { handlers: mailHandlers(mailWorld({ outbox })) },
});

/** Most stories fix no width: they are for a phone and for a desktop. */
const meta = {
	title: "Mail/Outbox",
	component: AppStory,
	args: { url: "/mail/outbox" },
	parameters: { layout: "fullscreen", ...withOutbox(oneOfEach) },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);
const phone = { viewport: { value: "mobile", isRotated: false } };
const opened = ({ outboxMessageId }: typeof sent) => ({
	url: `/mail/outbox/draft/${outboxMessageId}`,
});

const BUTTONS = ["Send again", "Edit as draft", "Delete"];

const expectButtons = async (names: string[]) => {
	for (const name of BUTTONS) {
		const button = page().queryByRole("button", { name });
		if (names.includes(name)) await expect(button).toBeVisible();
		else await expect(button).toBeNull();
	}
};

/** Only a mail that wasn't sent says why in its row, and no row has a button. */
export const List: Story = {
	play: async () => {
		for (const [subject, word] of [
			["Re: Q3 planning", "Sent"],
			["Design review notes", "Not sent"],
			["Signed lease", "May have been sent"],
			["Minutes", "Sent, not filed"],
		]) {
			const row = await page().findByRole("button", {
				name: new RegExp(subject),
			});
			await expect(within(row).getByText(word)).toBeVisible();
		}
		await expect(page().getByText("4 messages")).toBeVisible();
		await expect(page().getByText(/couldn't connect/)).toBeVisible();
		await expect(page().queryByText(/Sending stopped/)).toBeNull();
		await expectButtons([]);
	},
};

export const SevenNotSent: Story = {
	parameters: withOutbox(invitations(notSent, 7)),
	play: async () => {
		await expect(await page().findByText("7 not sent")).toBeVisible();
		await expect(
			page().getAllByRole("button", { name: "Send again" }),
		).toHaveLength(1);
	},
};

/** One press sends them all again, and never the one that may have been sent. */
export const SendAgain: Story = {
	parameters: withOutbox([...invitations(notSent, 7), mayHaveBeenSent]),
	play: async () => {
		await expect(await page().findByText("7 not sent")).toBeVisible();
		await userEvent.click(page().getByRole("button", { name: "Send again" }));
		await expect(await page().findByText("8 messages")).toBeVisible();
		for (const row of page().getAllByRole("button", { name: /Invitation/ }))
			await expect(within(row).getByText("Sent")).toBeVisible();
		await expect(page().getByText("May have been sent")).toBeVisible();
	},
};

export const Sent: Story = {
	args: opened(sent),
	play: async () => {
		await page().findByRole("heading", { name: "Re: Q3 planning" });
		await expectButtons([]);
	},
};

export const NotSent: Story = {
	args: opened(notSent),
	play: async () => {
		await page().findByRole("heading", { name: "Design review notes" });
		await expectButtons(["Send again", "Edit as draft", "Delete"]);
	},
};

export const MayHaveBeenSent: Story = {
	args: opened(mayHaveBeenSent),
	play: async () => {
		await page().findByRole("heading", { name: "Signed lease" });
		await expect(page().getByText(/Check with the recipient/)).toBeVisible();
		await expect(page().getByText("mira@example.org")).toBeVisible();
		await expectButtons(["Edit as draft", "Delete"]);
	},
};

export const SentNotFiled: Story = {
	args: opened(sentNotFiled),
	play: async () => {
		await page().findByRole("heading", { name: "Minutes" });
		await expectButtons(["Delete"]);
	},
};

/** The mail stays on the screen above the question, and a phone goes to the list. */
export const PhoneDelete: Story = {
	args: opened(mayHaveBeenSent),
	globals: phone,
	// Its own Outbox, because it loses a mail.
	parameters: withOutbox(oneOfEach),
	play: async () => {
		const remove = await page().findByRole("button", { name: "Delete" });
		await expect(remove.offsetHeight).toBeGreaterThanOrEqual(44);
		await userEvent.click(remove);
		const question = await page().findByRole("dialog", {
			name: "Delete the only copy?",
		});
		await expect(question).toBeVisible();
		await expect(page().getByText("Signed lease")).toBeVisible();
		await userEvent.click(
			within(question).getByRole("button", { name: "Delete" }),
		);
		await expect(await page().findByText("3 messages")).toBeVisible();
	},
};

export const DeleteAsks: Story = {
	args: opened(mayHaveBeenSent),
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Delete" }),
		);
		await expect(
			await page().findByRole("dialog", { name: "Delete the only copy?" }),
		).toBeVisible();
	},
};

/** The number counts what needs a look: two of the four. */
export const PhoneFolders: Story = {
	args: { url: "/mail/outbox#nav" },
	globals: phone,
	play: async () => {
		const folders = await page().findByRole("dialog", { name: "Folders" });
		await expect(
			await within(folders).findAllByRole("link", {
				name: "Outbox, 2 to check",
			}),
		).toHaveLength(1);
	},
};

export const Empty: Story = {
	parameters: withOutbox([]),
	play: async () => {
		await expect(await page().findByText("No outbox messages")).toBeVisible();
	},
};

/** Nobody knows what the outbox holds, so it doesn't say that it is empty. */
export const PhoneFailed: Story = {
	name: "Phone, failed",
	globals: phone,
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
	play: async () => {
		await expect(
			await page().findByText("Couldn't load messages"),
		).toBeVisible();
		await expect(page().getByRole("button", { name: "Retry" })).toBeVisible();
		await expect(page().queryByText("No outbox messages")).toBeNull();
	},
};
