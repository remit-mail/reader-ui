import type { Meta, StoryObj } from "@storybook/react-vite";
import { Drafts } from "./Drafts";

const meta = {
	title: "Playground/Proposed/Phone/Drafts",
	tags: ["proposed"],
	component: Drafts,
	args: { way: "select" },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof Drafts>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Select: Story = {};

export const Ticked: Story = {
	args: { ticked: ["draft-dinner", "draft-empty", "draft-library"] },
};

/** One question for drafts written here and drafts on the mail server. */
export const Asks: Story = { args: { ...Ticked.args, asks: true } };

export const Bins: Story = { args: { way: "bins" } };
