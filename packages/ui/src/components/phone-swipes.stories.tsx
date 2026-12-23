import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { PhoneDemo } from "./phone-demo.js";

const meta: Meta<typeof PhoneDemo> = {
	title: "Playground/Proposed/Phone view/3 Swipes and undo",
	component: PhoneDemo,
	tags: ["proposed"],
	globals: { viewport: { value: "mobile" } },
};
export default meta;
type Story = StoryObj<typeof PhoneDemo>;

/** Puts a finger on a row and drags it, without letting go. */
const drag = async (canvas: HTMLElement, from: string, by: number) => {
	const row = await within(canvas).findByRole("button", {
		name: new RegExp(from),
	});
	const { left, top, width } = row.getBoundingClientRect();
	const at = { clientX: left + width / 2, clientY: top + 20 };
	const finger = { pointerId: 1, pointerType: "touch", buttons: 1 };
	fireEvent.pointerDown(row, { ...finger, ...at });
	for (const part of [0.25, 0.5, 0.75, 1]) {
		fireEvent.pointerMove(row, {
			...finger,
			...at,
			clientX: at.clientX + by * part,
		});
	}
	return () =>
		fireEvent.pointerUp(row, {
			...finger,
			...at,
			buttons: 0,
			clientX: at.clientX + by,
		});
};

/** Swipe left for Trash and right for Archive. */
export const Inbox: Story = {};

/** Not far enough yet: letting go here slides the row back. */
export const TooShort: Story = {
	play: async ({ canvasElement }) => {
		await drag(canvasElement, "Choir", -70);
	},
};

/** The full colour says that letting go now moves it to Trash. */
export const FarEnoughForTrash: Story = {
	play: async ({ canvasElement }) => {
		await drag(canvasElement, "Choir", -130);
	},
};

/** The same to the right, for Archive. */
export const FarEnoughForArchive: Story = {
	play: async ({ canvasElement }) => {
		await drag(canvasElement, "Choir", 130);
	},
};

/** The row is gone and the line on the bar brings it back, for 10 seconds. */
export const Undo: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		const letGo = await drag(canvasElement, "Choir", -130);
		letGo();
		await waitFor(() => expect(page.queryByText(/Choir/)).toBeNull());
		await expect(page.getByRole("status")).toHaveTextContent("Moved to Trash");
	},
};

/** The line also shows on the list after Archive on an open email. */
export const UndoAfterAnOpenEmail: Story = {
	args: { mailId: "mail-1" },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.click(await page.findByRole("button", { name: "Archive" }));
		await expect(page.getByRole("status")).toHaveTextContent(
			"Moved to Archive",
		);
	},
};

/** Starred holds mail from every folder, so only Trash is on offer. */
export const Starred: Story = { args: { navId: "flagged" } };

/** Trash has no swipes: nothing may erase an email with one movement. */
export const Trash: Story = { args: { navId: "personal/Trash" } };
