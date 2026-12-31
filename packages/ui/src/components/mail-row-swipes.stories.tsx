import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, within } from "storybook/test";
import { MailRowSwipes } from "./mail-row-swipes.js";
import { ComfortableRowBody, comfortableRowClass } from "./message-row.js";

const meta: Meta<typeof MailRowSwipes> = {
	title: "Design System/Mail/Row swipes",
	component: MailRowSwipes,
	globals: { viewport: { value: "mobile" } },
	args: {
		onTrash: () => undefined,
		onArchive: () => undefined,
		children: (
			<button type="button" className={comfortableRowClass({})}>
				<ComfortableRowBody
					thread={{
						id: "choir",
						fromName: "Choir board",
						subject: "Choir practice moves to Tuesday",
						snippet: "The hall is taken on Monday, so we sing a day later.",
						timeLabel: "9:42",
						isRead: false,
					}}
				/>
			</button>
		),
	},
	decorators: [
		(Story) => (
			<div className="p-2">
				<Story />
			</div>
		),
	],
};
export default meta;
type Story = StoryObj<typeof MailRowSwipes>;

/** Drags the row with a finger that stays down, and answers how far it went. */
const drag = async (canvas: HTMLElement, by: number): Promise<number> => {
	const row = await within(canvas).findByRole("button", { name: /Choir/ });
	const { left, top, width } = row.getBoundingClientRect();
	const at = (x: number) => ({
		pointerId: 1,
		pointerType: "touch",
		isPrimary: true,
		buttons: 1,
		clientX: left + width / 2 + x,
		clientY: top + 20,
	});
	fireEvent.pointerDown(row, at(0));
	for (const part of [0.25, 0.5, 0.75, 1])
		fireEvent.pointerMove(row, at(by * part));
	return row.getBoundingClientRect().left - left;
};

export const AtRest: Story = {};

/** Letting go here slides the row back. */
export const TooShort: Story = {
	play: async ({ canvasElement }) => {
		await expect(await drag(canvasElement, -70)).toBeLessThan(0);
	},
};

/** The full colour says that letting go now moves the mail to Trash. */
export const FarEnoughForTrash: Story = {
	play: async ({ canvasElement }) => {
		await expect(await drag(canvasElement, -150)).toBeLessThan(-96);
	},
};

export const FarEnoughForArchive: Story = {
	play: async ({ canvasElement }) => {
		await expect(await drag(canvasElement, 150)).toBeGreaterThan(96);
	},
};

/** A side without an action doesn't move, such as Archive in Starred. */
export const TrashOnly: Story = {
	args: { onArchive: undefined },
	play: async ({ canvasElement }) => {
		await expect(await drag(canvasElement, 150)).toBe(0);
	},
};
