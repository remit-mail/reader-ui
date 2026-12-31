import type { Meta, StoryObj } from "@storybook/react-vite";
import { Selecting } from "./Selecting";

const three = ["booklets", "parcel", "digest"];

const meta = {
	title: "Playground/Proposed/Phone/Selecting several",
	tags: ["proposed"],
	component: Selecting,
	args: { ticked: three },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof Selecting>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Ticked: Story = {};

/** After Select in the top line. The buttons wait for the first tick. */
export const NothingTickedYet: Story = { args: { ticked: [] } };

export const More: Story = { args: { drawer: "more" } };

export const Move: Story = { args: { drawer: "move" } };

export const MoveFromTwoAccounts: Story = {
	args: { drawer: "move", twoAccounts: true },
};

/** Erasing mail for good keeps its question. */
export const InTrash: Story = { args: { inTrash: true, asksToErase: true } };
