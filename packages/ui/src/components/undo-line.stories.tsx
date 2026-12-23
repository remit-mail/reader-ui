import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AppTabBar } from "./app-tab-bar.js";
import { ComposeFab } from "./compose-fab.js";
import { UndoLine } from "./undo-line.js";

/**
 * On a phone, the last archive, move or delete and its undo. On desktop the page
 * banner says it.
 */
const meta = {
	title: "Design System/Feedback/UndoLine",
	component: UndoLine,
	args: { title: "Moved to Archive", onUndo: fn(), onExpire: fn() },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	decorators: [
		(Story) => (
			<div
				className="flex h-dvh flex-col bg-background"
				style={{ "--app-tab-bar": "3.5rem" } as React.CSSProperties}
			>
				<main className="min-h-0 flex-1 p-4 text-sm text-muted-foreground">
					The list keeps its place under the line.
				</main>
				<ComposeFab onCompose={() => undefined} />
				<AppTabBar
					items={[
						{ id: "mail", label: "Mail", href: "#mail" },
						{ id: "calendar", label: "Calendar", href: "#calendar" },
					]}
					active="mail"
					onNavigate={() => undefined}
				/>
				<Story />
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
	args: { title: "Moved to Receipts and warranties for the kitchen" },
};

export const Undoing: Story = {
	args: { title: "Undoing…", onUndo: undefined },
};

export const GoesByItself: Story = {
	tags: ["!dev"],
	args: { durationMs: 200 },
	play: async ({ args }) => {
		await waitFor(() => expect(args.onExpire).toHaveBeenCalledOnce());
	},
};
