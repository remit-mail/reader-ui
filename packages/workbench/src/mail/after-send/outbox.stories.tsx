import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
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

const pressDelete = async () => {
	const buttons = await page().findAllByRole("button", { name: "Delete" });
	const last = buttons.at(-1);
	if (!last) throw new Error("no Delete on the opened mail");
	await userEvent.click(last);
};

export const List: Story = {};

export const Sent: Story = { args: { openId: sent.outboxMessageId } };

export const NotSent: Story = { args: { openId: notSent.outboxMessageId } };

export const MayHaveBeenSent: Story = {
	args: { openId: mayHaveBeenSent.outboxMessageId },
};

export const SentNotFiled: Story = {
	args: { openId: sentNotFiled.outboxMessageId },
};

export const DeleteAsks: Story = {
	args: { openId: notSent.outboxMessageId },
	play: async () => {
		await pressDelete();
		await expect(
			await page().findByRole("dialog", { name: "Delete this message?" }),
		).toBeVisible();
	},
};

export const DeleteAsksForTheOnlyCopy: Story = {
	args: { openId: mayHaveBeenSent.outboxMessageId },
	play: async () => {
		await pressDelete();
		await expect(
			await page().findByRole("dialog", { name: "Delete the only copy?" }),
		).toBeVisible();
	},
};

/** The number beside Outbox counts what needs a look: two of the four. */
export const PhoneFolders: Story = {
	args: { foldersOpen: true },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		const outbox = await page().findByRole("button", { name: /^Outbox, 2/ });
		outbox.scrollIntoView({ block: "center" });
		await expect(outbox).toBeVisible();
	},
};
