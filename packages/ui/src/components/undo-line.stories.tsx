import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CalendarDays, Folder } from "../icons.js";
import { PhoneBar } from "./phone-bar.js";
import { UndoLine } from "./undo-line.js";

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
		(Story) => (
			<div className="relative h-dvh bg-background p-4 text-sm text-muted-foreground">
				The list keeps its place under the line.
				<PhoneBar
					label="Main"
					notice={<Story />}
					tabs={[
						{ label: "Mail", icon: Folder, opens: true },
						{ label: "Calendar", icon: CalendarDays },
					]}
					drawer={{
						title: "Folders",
						open: false,
						onOpenChange: () => undefined,
						children: null,
					}}
				/>
			</div>
		),
	],
} satisfies Meta<typeof UndoLine>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Undo" }),
		);
		await expect(args.onUndo).toHaveBeenCalledOnce();
	},
};

export const Dark: Story = { parameters: { theme: "dark" } };

/** A long folder name is cut off, and Undo keeps its place. */
export const LongFolderName: Story = {
	args: {
		title: "Moved to Receipts and warranties for the kitchen and the shed",
	},
	play: async ({ canvasElement }) => {
		const undo = within(canvasElement).getByRole("button", { name: "Undo" });
		await expect(undo.getBoundingClientRect().right).toBeLessThan(innerWidth);
	},
};

export const Undoing: Story = {
	args: { title: "Undoing…", onUndo: undefined },
};

export const GoesByItself: Story = {
	tags: ["!dev"],
	args: { expiresAt: 0 },
	play: async ({ args }) => {
		await waitFor(() => expect(args.onExpire).toHaveBeenCalledOnce(), {
			timeout: 3000,
		});
	},
};
