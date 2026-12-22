import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, waitFor } from "storybook/test";
import { KeyboardShortcutsPanel } from "./keyboard-shortcuts-panel.js";

const meta: Meta<typeof KeyboardShortcutsPanel> = {
	title: "Overlays/Keyboard shortcuts",
	component: KeyboardShortcutsPanel,
	parameters: { layout: "fullscreen" },
	args: { isOpen: true, onClose: () => {} },
};
export default meta;

export const Default: StoryObj<typeof KeyboardShortcutsPanel> = {
	play: async () => {
		const panel = await screen.findByRole("dialog");
		await waitFor(() => expect(panel).toHaveFocus());
	},
};
export const Phone: StoryObj<typeof KeyboardShortcutsPanel> = {
	globals: { viewport: { value: "mobile" } },
};
