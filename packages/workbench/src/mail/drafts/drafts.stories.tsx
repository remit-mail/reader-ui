import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	PERSONAL,
} from "@/mocks/story-frame/mail-world";
import { longPress } from "@/mocks/story-frame/touch";

const world = mailWorld();
const draftsMailboxId = mailboxIdFor(PERSONAL, "Drafts");

const meta = {
	title: "Mail/Drafts",
	component: AppStory,
	args: { url: `/mail/${draftsMailboxId}` },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Segmented: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Not yet sent (Remit)")).toBeVisible();
		await expect(canvas.getByText("On the server")).toBeVisible();
		await expect(canvas.getByText("Re: Q3 planning")).toBeVisible();
		await expect(canvas.getByText("Re: Conference talk outline")).toBeVisible();
	},
};

const phone = { viewport: { value: "mobile", isRotated: false } };

export const Phone: Story = {
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Not yet sent (Remit)")).toBeVisible();
	},
};

/** A finger held on a draft ticks it. The next taps tick, and none opens a draft. */
export const PhoneTicked: Story = {
	name: "Phone ticked",
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const row = async (subject: string) =>
			canvas.findByRole("button", { name: new RegExp(subject) });
		const ticked = () =>
			canvas
				.queryAllByRole("button", { name: "Deselect message" })
				.map((box) => box.closest("[aria-description]"));

		const first = await row("Q3 planning");
		await longPress(first);
		await expect(ticked()).toEqual([first]);
		await expect(canvas.getByText("1 message selected")).toBeVisible();

		const second = await row("Conference talk outline");
		await userEvent.click(second);
		await expect(ticked()).toEqual([first, second]);

		await userEvent.click(
			canvas.getByRole("button", { name: "Cancel selection" }),
		);
		await expect(ticked()).toEqual([]);

		await longPress(second);
		await expect(ticked()).toEqual([second]);
	},
};

const emptyWorld = {
	...world,
	threads: world.threads.filter((row) => row.mailboxId !== draftsMailboxId),
	outbox: world.outbox.filter((message) => message.status !== "draft"),
};

export const Empty: Story = {
	parameters: { msw: { handlers: mailHandlers(emptyWorld) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("No drafts")).toBeVisible();
	},
};

/** The message sits where an empty Sent has it, without a second line. */
export const PhoneEmpty: Story = {
	...Empty,
	name: "Phone empty",
	globals: phone,
	play: async ({ canvasElement }) => {
		const page = within(document.body);
		const top = async (text: string) =>
			(await within(canvasElement).findByText(text)).getBoundingClientRect()
				.top;
		const drafts = await top("No drafts");
		await expect(page.queryByText(/start composing/)).toBeNull();

		await userEvent.click(page.getByRole("button", { name: "Mail" }));
		await userEvent.click(await page.findByText("Sent"));
		await expect(await top("No messages in Sent")).toBe(drafts);

		await userEvent.click(page.getByRole("button", { name: "Mail" }));
		await userEvent.click(await page.findByText("Drafts"));
		await expect(await top("No drafts")).toBe(drafts);
	},
};
