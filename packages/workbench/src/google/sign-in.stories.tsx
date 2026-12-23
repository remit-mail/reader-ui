import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	Added,
	BoxLeftOpen,
	ChooseServices,
	OtherAccount,
	PickAccount,
} from "./SignIn";

const meta = {
	title: "Playground/Proposed/Google/Sign in",
	tags: ["proposed"],
	parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

export const Account: Story = {
	name: "1 Pick an account",
	render: () => <PickAccount offered={["Calendar"]} />,
};

export const Google: Story = {
	name: "2 Sign in",
	render: () => <ChooseServices offered={["Calendar"]} />,
};

export const Done: Story = {
	name: "3 Added",
	render: () => <Added services={["Calendar"]} />,
};

export const NothingShared: Story = {
	name: "A box at Google left open",
	render: () => <BoxLeftOpen mailCameIn={false} />,
};

export const Other: Story = {
	name: "Another account picked at Google",
	render: () => <OtherAccount />,
};
