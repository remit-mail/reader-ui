import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import "./i18n";
import { OfflineChoicePrompt } from "./OfflineProvider";

const meta = {
	title: "Playground/Shipped/Downloads/Offline choice",
	component: OfflineChoicePrompt,
	args: { onChoose: fn() },
} satisfies Meta<typeof OfflineChoicePrompt>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ask: Story = {};
