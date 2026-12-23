import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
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
const tablet = { viewport: { value: "tablet", isRotated: false } };

export const Phone: Story = {
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Not yet sent (Remit)")).toBeVisible();
	},
};

/** A finger held on a draft does nothing. A tap still opens it. */
export const PhoneHeld: Story = {
	name: "Phone held",
	tags: ["!dev"],
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const rows = [/Q3 planning/, /Conference talk outline/];
		await canvas.findByRole("button", { name: rows[0] });
		const list = canvasElement.innerHTML;
		for (const name of rows) {
			const row = canvas.getByRole("button", { name });
			await longPress(row);
			await expect(canvasElement.innerHTML).toBe(list);
			const menu = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});
			row.dispatchEvent(menu);
			await expect(menu.defaultPrevented).toBe(true);
		}
		await userEvent.click(canvas.getByRole("button", { name: rows[0] }));
		await waitFor(() => expect(canvas.queryByText("On the server")).toBeNull());
	},
};

/** The end of the row opens the draft too. No button lies there unseen. */
export const TabletRowEnd: Story = {
	name: "Tablet row end",
	tags: ["!dev"],
	globals: tablet,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const row = await canvas.findByRole("button", { name: /Q3 planning/ });
		const { right, top, height } = row.getBoundingClientRect();
		const end = document.elementFromPoint(right - 25, top + height / 3);
		if (!end) throw new Error("the row's end is off the screen");
		await userEvent.click(end);
		await waitFor(() => expect(canvas.queryByText("On the server")).toBeNull());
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

export const TabletEmpty: Story = {
	...PhoneEmpty,
	name: "Tablet empty",
	tags: ["!dev"],
	globals: tablet,
};
