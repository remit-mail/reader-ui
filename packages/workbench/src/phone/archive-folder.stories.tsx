import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArchiveFolder } from "./ArchiveFolder";

const meta = {
	title: "Playground/Proposed/Phone/Archive folder",
	tags: ["proposed"],
	component: ArchiveFolder,
	args: { way: "like-trash", count: 1 },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof ArchiveFolder>;
export default meta;

type Story = StoryObj<typeof meta>;

export const LikeTrash: Story = {};

/** The button that archives comes once a folder is chosen. */
export const LikeTrashChosen: Story = { args: { chosen: "done" } };

export const OneTap: Story = { args: { way: "one-tap" } };
