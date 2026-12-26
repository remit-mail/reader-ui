import type { Meta, StoryObj } from "@storybook/react-vite";
import { AskSorter } from "./SignIn";

const meta = {
	title: "Playground/Proposed/Google/Sign in, later with mail",
	tags: ["proposed"],
	parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

export const Sorter: Story = {
	name: "3 May another company sort the mail",
	render: () => <AskSorter />,
};
