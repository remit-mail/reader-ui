import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { CalendarDays, Folder, Search, SquarePen } from "../icons.js";
import { PhoneBar } from "./phone-bar.js";
import { UndoLine } from "./undo-line.js";

const nothing = () => undefined;

/**
 * On a phone, the last archive, move or delete and its undo. On desktop the page
 * banner says it.
 */
const meta = {
	title: "Design System/Feedback/UndoLine",
	component: UndoLine,
	args: {
		title: "Moved to Archive",
		onUndo: fn(),
		onExpire: fn(),
		expiresAt: Number.MAX_SAFE_INTEGER,
	},
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	decorators: [
		(Story) => {
			const [open, setOpen] = useState(false);
			return (
				<div className="relative h-dvh bg-background">
					<main className="p-4 text-sm text-muted-foreground">
						The list keeps its place under the line.
					</main>
					<PhoneBar
						label="Main"
						notice={<Story />}
						tabs={[
							{ label: "Mail", icon: Folder, current: true, opens: true },
							{ label: "Calendar", icon: CalendarDays, onClick: nothing },
							{ label: "Search", icon: Search, onClick: nothing },
						]}
						action={{ label: "New message", icon: SquarePen, onClick: nothing }}
						drawer={{
							title: "Folders",
							open,
							onOpenChange: setOpen,
							children: <div className="h-96">Folders</div>,
						}}
					/>
				</div>
			);
		},
	],
} satisfies Meta<typeof UndoLine>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		const bar = canvas.getByRole("navigation", { name: "Main" });
		// The line slides up into its place.
		await waitFor(() =>
			expect(
				canvas.getByRole("status").getBoundingClientRect().bottom,
			).toBeLessThan(bar.getBoundingClientRect().top),
		);
		await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
		await expect(args.onUndo).toHaveBeenCalledOnce();
	},
};

/** The folders come up over the line, not under it. */
export const BehindTheDrawer: Story = {
	play: async ({ canvasElement }) => {
		const undo = within(canvasElement).getByRole("button", { name: "Undo" });
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Mail" }),
		);
		await screen.findByRole("dialog", { name: "Folders" });
		const { x, y, width, height } = undo.getBoundingClientRect();
		await waitFor(() =>
			expect(
				undo.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
			).toBe(false),
		);
	},
};

export const Dark: Story = { parameters: { theme: "dark" } };

/** A long folder name is cut off, and Undo keeps its place. */
export const LongFolderName: Story = {
	args: { title: "Moved to Receipts and warranties for the kitchen" },
};

export const Undoing: Story = {
	args: { title: "Undoing…", onUndo: undefined },
};

export const GoesByItself: Story = {
	tags: ["!dev"],
	args: { expiresAt: 0 },
	play: async ({ args }) => {
		await waitFor(() => expect(args.onExpire).toHaveBeenCalledOnce());
	},
};
