import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
	invitations,
	mayHaveBeenSent,
	notSent,
	oneOfEach,
	sent,
	sentNotFiled,
} from "./mails";
import { OutboxDrawing } from "./OutboxDrawing";

/** No story fixes the width: each one is drawn for a phone and for a desktop. */
const meta = {
	title: "Playground/Proposed/After Send/Outbox",
	tags: ["proposed"],
	component: OutboxDrawing,
	args: { mails: oneOfEach },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof OutboxDrawing>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

export const List: Story = {};

/** One press sends them all again. */
export const SevenNotSent: Story = { args: { mails: invitations(notSent, 7) } };

export const Sent: Story = { args: { openId: sent.outboxMessageId } };

export const NotSent: Story = { args: { openId: notSent.outboxMessageId } };

export const MayHaveBeenSent: Story = {
	args: { openId: mayHaveBeenSent.outboxMessageId },
};

export const SentNotFiled: Story = {
	args: { openId: sentNotFiled.outboxMessageId },
};

export const DeleteAsks: Story = {
	args: { openId: mayHaveBeenSent.outboxMessageId },
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Delete" }),
		);
		await expect(
			await page().findByRole("dialog", { name: "Delete the only copy?" }),
		).toBeVisible();
	},
};

/** The number beside Outbox counts what needs a look: two of the four. */
export const PhoneFolders: Story = {
	args: { foldersOpen: true },
	globals: { viewport: { value: "mobile", isRotated: false } },
};
