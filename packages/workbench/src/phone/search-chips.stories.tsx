import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchChips } from "./SearchChips";

const meta = {
	title: "Playground/Proposed/Phone/Search chips",
	tags: ["proposed"],
	component: SearchChips,
	args: { size: "thumb" },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof SearchChips>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Today: Story = { args: { size: "today" } };

export const FitAThumb: Story = {};
