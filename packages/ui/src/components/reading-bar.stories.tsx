import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { LabelDrawer } from "./label-drawer.js";
import { MobileReadingPane } from "./mobile-reading-pane.js";
import { MoveDrawer } from "./move-drawer.js";
import {
	ReadingBar,
	type ReadingBarProps,
	type ReadingDrawer,
} from "./reading-bar.js";
import { UndoLine } from "./undo-line.js";

const nothing = () => undefined;

const folders = [
	{
		id: "inbox",
		label: "Inbox",
		path: "INBOX",
		role: "inbox",
		isCurrent: true,
	},
	{ id: "allotment", label: "Allotment", path: "Allotment" },
	{ id: "seeds", label: "Seeds", path: "Allotment/Seeds" },
	{ id: "receipts", label: "Receipts", path: "Receipts" },
	{ id: "archive", label: "Archive", path: "Archive", role: "archive" },
	{ id: "junk", label: "Spam", path: "Spam", role: "junk" },
	{ id: "trash", label: "Trash", path: "Trash", role: "trash" },
] as const;

function Demo({
	starts,
	...bar
}: Partial<ReadingBarProps> & { starts?: ReadingDrawer }) {
	const [drawer, setDrawer] = useState(starts ?? "more");
	const [open, setOpen] = useState(starts !== undefined);
	const close = () => setOpen(false);
	return (
		<div className="h-dvh">
			<MobileReadingPane
				id="open"
				subject="Two hundred booklets for the seed swap, ready on Friday"
				onBack={nothing}
				bar={
					<ReadingBar
						from="Print shop"
						onTrash={nothing}
						onArchive={nothing}
						onReply={nothing}
						drawer={drawer}
						open={open}
						onOpen={(next) => {
							setDrawer(next);
							setOpen(true);
						}}
						onClose={close}
						move={<MoveDrawer folders={folders} open={open} onMove={close} />}
						labels={
							<LabelDrawer
								labels={[
									{ id: "a", name: "Garden", color: "Green", applied: true },
									{ id: "b", name: "To pay", color: "Red", applied: false },
								]}
								onPick={close}
							/>
						}
						more={{
							onReplyAll: close,
							onForward: close,
							onToggleStar: close,
							read: true,
							onToggleRead: close,
							onLabel: () => setDrawer("label"),
							onToggleSpam: close,
							onDetails: close,
							onToggleTrusted: close,
							onToggleRaw: close,
						}}
						{...bar}
					/>
				}
			>
				{Array.from({ length: 30 }, (_, index) => (
					<p key={String(index)} className="px-4 py-2 text-sm">
						Paragraph {index + 1}. The booklets are folded and stapled, and the
						box is by the door.
					</p>
				))}
			</MobileReadingPane>
		</div>
	);
}

/**
 * The bottom bar of an open email on a phone, with the drawer it pulls up. The
 * email scrolls behind it.
 */
const meta: Meta<typeof Demo> = {
	title: "Layout/Email bar",
	component: Demo,
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile" } },
};
export default meta;

type Story = StoryObj<typeof Demo>;

export const OneEmail: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await userEvent.click(page.getByRole("button", { name: "More" }));
		await page.findByRole("dialog", { name: "Email from Print shop" });
		await userEvent.click(page.getByRole("button", { name: "Apply label" }));
		const labels = await page.findByRole("dialog", { name: "Apply label" });
		await userEvent.click(
			within(labels).getByRole("button", { name: "To pay" }),
		);
		await waitFor(() => expect(page.queryByRole("dialog")).toBeNull());
	},
};

/** In a conversation with several emails open, the bar says which one it acts on. */
export const SaysWhichEmail: Story = {
	args: { actsOn: { from: "Print shop", at: "08:55" } },
};

/** A long name is cut off, and the time keeps its place. */
export const SaysWhichEmailWithUndo: Story = {
	args: {
		actsOn: {
			from: "The neighbourhood lantern festival committee",
			at: "14 Sep, 08:55",
		},
		notice: (
			<UndoLine
				title="Moved to Archive"
				onUndo={nothing}
				onExpire={nothing}
				expiresAt={Number.MAX_SAFE_INTEGER}
			/>
		),
	},
};

/** The narrowest common phone. */
export const Narrow: Story = {
	globals: { viewport: { value: "mobileNarrow" } },
	args: SaysWhichEmailWithUndo.args,
	play: async ({ canvasElement }) => {
		for (const name of ["Undo", "Reply"]) {
			const button = within(canvasElement).getByRole("button", { name });
			await expect(button.getBoundingClientRect().right).toBeLessThan(
				innerWidth,
			);
		}
	},
};

/** Trash erases, after a question, so its button says Delete. */
export const InTrash: Story = { args: { inTrash: true } };

/** Archive stays in its place, off, and says why. */
export const InArchive: Story = { args: { archiveOff: "Archived" } };

export const More: Story = { args: { starts: "more" } };

/** One tap moves, because Undo brings it back. */
export const Move: Story = {
	args: { starts: "move", account: "alice@example.org" },
};

export const Label: Story = { args: { starts: "label" } };

export const Dark: Story = {
	args: { ...SaysWhichEmailWithUndo.args },
	parameters: { theme: "dark" },
};
