import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { ConfirmPrompt } from "./confirm-prompt.js";
import { ConfirmAction } from "./ui/confirm-action.js";

const meta: Meta<typeof ConfirmPrompt> = {
	title: "Overlays/Confirmations",
	component: ConfirmPrompt,
	parameters: { layout: "fullscreen" },
	args: {
		isOpen: true,
		title: "Permanently delete 3 messages?",
		description: "They are erased from the mail server. This cannot be undone.",
		confirmLabel: "Delete permanently",
		destructive: true,
		onConfirm: () => {},
		onCancel: () => {},
	},
};
export default meta;

const cancelHasFocus = async () => {
	const cancel = await screen.findByRole("button", { name: "Cancel" });
	await waitFor(() => expect(cancel).toHaveFocus());
};

type Story = StoryObj<typeof ConfirmPrompt>;

const phone = { globals: { viewport: { value: "mobile" } } } as const;

/** For a shortcut, a swipe or a menu item: nothing on the page starts it. */
export const Prompt: Story = { play: cancelHasFocus };
export const PromptPhone: Story = { ...phone, play: cancelHasFocus };
export const Busy: Story = {
	args: { isBusy: true, confirmLabel: "Deleting…" },
};

/** For one button on the page: the question takes the button's place. */
export const InPlace: Story = {
	render: () => (
		<div className="max-w-2xl p-6">
			<ConfirmAction
				label="Empty Trash"
				description="Every message in the Trash is erased from the mail server. This cannot be undone."
				confirmLabel="Empty Trash"
				destructive
				onConfirm={() => {}}
			/>
		</div>
	),
	play: async () => {
		await userEvent.click(screen.getByRole("button", { name: "Empty Trash" }));
		await expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
	},
};
export const InPlacePhone: Story = { ...phone, ...InPlace };
