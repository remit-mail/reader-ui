import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Button } from "./button.js";
import { ConfirmDialog, type ConfirmDialogProps } from "./confirm-dialog.js";
import { Dialog } from "./dialog.js";

const meta: Meta<typeof Dialog> = {
	title: "Overlays/Dialog",
	component: Dialog,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof Dialog>;

function Demo({ initialOpen = true }: { initialOpen?: boolean }) {
	const [open, setOpen] = useState(initialOpen);
	return (
		<div className="h-dvh bg-canvas p-6">
			<Button variant="secondary" onClick={() => setOpen(true)}>
				Open dialog
			</Button>
			<Dialog open={open} onClose={() => setOpen(false)} title="Move message">
				<div className="flex flex-col gap-3 p-4">
					<input
						aria-label="Folder"
						placeholder="Folder"
						className="h-9 rounded-md border border-line bg-surface px-2 text-sm text-fg"
					/>
					<div className="flex justify-end gap-2">
						<Button variant="ghost" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button onClick={() => setOpen(false)}>Move</Button>
					</div>
				</div>
			</Dialog>
		</div>
	);
}

export const Default: Story = {
	render: () => <Demo />,
};

/**
 * The dialog claims `aria-modal`, so the page behind it is hidden from a screen
 * reader and the keyboard has to agree: focus opens on the first control, Tab
 * off the last wraps to the first, Shift+Tab off the first wraps to the last,
 * and neither reaches the button behind the scrim.
 */
export const TrapsTabAtBothEdges: Story = {
	render: () => <Demo />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const first = canvas.getByLabelText("Folder");
		const last = canvas.getByRole("button", { name: "Move" });
		const opener = canvas.getByRole("button", { name: "Open dialog" });

		await expect(first).toHaveFocus();

		await userEvent.tab();
		await expect(canvas.getByRole("button", { name: "Cancel" })).toHaveFocus();
		await userEvent.tab();
		await expect(last).toHaveFocus();

		await userEvent.tab();
		await expect(first).toHaveFocus();
		await expect(opener).not.toHaveFocus();

		await userEvent.tab({ shift: true });
		await expect(last).toHaveFocus();
		await expect(opener).not.toHaveFocus();
	},
};

/**
 * Escape dismisses the dialog and hands focus back to whatever opened it, so a
 * keyboard user is never left parked on a surface that has gone.
 */
export const EscapeReturnsFocus: Story = {
	render: () => <Demo initialOpen={false} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const opener = canvas.getByRole("button", { name: "Open dialog" });

		await userEvent.click(opener);
		await expect(canvas.getByLabelText("Folder")).toHaveFocus();

		await userEvent.keyboard("{Escape}");
		await expect(canvas.queryByRole("dialog")).toBeNull();
		await expect(opener).toHaveFocus();
	},
};

function StackedDemo() {
	const [navOpen, setNavOpen] = useState(true);
	const [moveOpen, setMoveOpen] = useState(true);
	return (
		<div className="h-dvh bg-canvas p-6">
			<Dialog
				open={navOpen}
				onClose={() => setNavOpen(false)}
				title="Folders"
				anchor="left"
			>
				<nav className="flex flex-col gap-2 p-4">
					<Button variant="ghost">Inbox</Button>
					<Button variant="ghost">Archive</Button>
				</nav>
			</Dialog>
			<Dialog
				open={moveOpen}
				onClose={() => setMoveOpen(false)}
				title="Move message"
			>
				<div className="flex justify-end gap-2 p-4">
					<Button variant="ghost" onClick={() => setMoveOpen(false)}>
						Cancel
					</Button>
					<Button onClick={() => setMoveOpen(false)}>Move</Button>
				</div>
			</Dialog>
		</div>
	);
}

/**
 * At narrow widths the nav drawer is a dialog too, so two `aria-modal` surfaces
 * can be up at once. Tab belongs to the one on top: it cycles between Cancel and
 * Move and never reaches the folder list behind it (#1204).
 */
export const TabStaysInTheTopSurface: Story = {
	render: () => <StackedDemo />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const cancel = canvas.getByRole("button", { name: "Cancel" });
		const move = canvas.getByRole("button", { name: "Move" });
		const inbox = canvas.getByRole("button", { name: "Inbox" });
		const archive = canvas.getByRole("button", { name: "Archive" });

		await expect(cancel).toHaveFocus();

		await userEvent.tab();
		await expect(move).toHaveFocus();

		await userEvent.tab();
		await expect(cancel).toHaveFocus();
		await expect(inbox).not.toHaveFocus();
		await expect(archive).not.toHaveFocus();

		await userEvent.tab({ shift: true });
		await expect(move).toHaveFocus();
		await expect(archive).not.toHaveFocus();
	},
};

type ConfirmStory = StoryObj<typeof ConfirmDialog>;

function confirmStory(args: Partial<ConfirmDialogProps> = {}): ConfirmStory {
	return {
		parameters: { layout: "centered" },
		render: (props) => <ConfirmDialog {...props} />,
		args: {
			isOpen: true,
			title: "Move 3,412 messages to Trash?",
			description: "You can restore them from Trash later.",
			confirmLabel: "Move to Trash",
			destructive: true,
			onConfirm: () => undefined,
			onCancel: () => undefined,
			...args,
		},
	};
}

/**
 * A single corner tap on the bar's delete icon used to fall straight through
 * to a delete with nothing in between — this is what now sits in the way.
 * Wording says "Move … to Trash", not "Delete": the operation is reversible
 * (IMAP delete moves to Trash), and the confirmation copy says so rather than
 * reading as final.
 */
export const ConfirmMoveToTrash: ConfirmStory = confirmStory();

export const ConfirmOneMessage: ConfirmStory = confirmStory({
	title: "Move 1 message to Trash?",
});

/** The mutation is in flight: the confirm button disables rather than
 *  allowing a second concurrent delete request. */
export const ConfirmBusy: ConfirmStory = confirmStory({
	isBusy: true,
});

/** A non-destructive confirmation (no `destructive`) uses the accent
 *  affirmative styling instead of danger. */
export const ConfirmNonDestructive: ConfirmStory = confirmStory({
	title: "Archive 12 messages?",
	description: undefined,
	confirmLabel: "Archive",
	destructive: false,
});

/**
 * Deleting mail that already sits in Trash expunges it on the server, so the
 * dialog asks that question instead of "move to Trash?" — the wording follows
 * the consequence, never the button that opened it (#845). On Flagged and the
 * brief the rows span mailboxes, and one row bound for an expunge is enough to
 * make the whole delete unrecoverable, so a mixed set is asked here too (#855).
 */
export const ConfirmPermanentDelete: ConfirmStory = confirmStory({
	title: "Permanently delete 12 messages?",
	description: "They are erased from the mail server and cannot be restored.",
	confirmLabel: "Delete permanently",
});

/**
 * The account's Trash appointment has not resolved yet, so which of the two
 * dialogs above applies is not yet known. Rather than guess the reversible
 * wording over what may be an expunge, the copy stays neutral and the confirm
 * holds until the answer arrives.
 */
export const ConfirmOutcomeUnknown: ConfirmStory = confirmStory({
	title: "Delete 12 messages?",
	description: "Checking where this account files deleted mail…",
	confirmLabel: "Delete",
	isBusy: true,
});

/**
 * The read for those appointments failed rather than lagged, so there is no
 * answer coming and nothing to confirm. The dialog states the refusal and its
 * affirmative control is the way back in — never the delete, and never a button
 * that cannot be pressed (#855).
 */
export const ConfirmOutcomeUnavailable: ConfirmStory = confirmStory({
	title: "Can't delete 12 messages",
	description:
		"reader couldn't read this account's folder settings, so it can't say whether this would move the mail to Trash or erase it. Nothing has been deleted.",
	confirmLabel: "Sign in again",
	destructive: false,
});
