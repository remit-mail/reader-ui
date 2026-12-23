import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	Added,
	AskSorter,
	BoxLeftOpen,
	ChooseServices,
	PickAccount,
} from "./SignIn";

const meta = {
	title: "Playground/Proposed/Google/Sign in, later with mail",
	tags: ["proposed"],
	parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

export const Account: Story = {
	name: "1 Pick an account",
	render: () => <PickAccount offered={["Mail", "Calendar"]} />,
};

export const Google: Story = {
	name: "2 Sign in",
	render: () => <ChooseServices offered={["Mail", "Calendar"]} />,
};

export const NothingTicked: Story = {
	name: "2 Nothing ticked",
	render: () => <ChooseServices offered={["Mail", "Calendar"]} refused />,
};

export const Sorter: Story = {
	name: "3 May another company sort the mail",
	render: () => <AskSorter />,
};

export const Done: Story = {
	name: "4 Added",
	render: () => <Added services={["Mail", "Calendar"]} />,
};

export const NoCalendar: Story = {
	name: "A box at Google left open",
	render: () => <BoxLeftOpen mailCameIn />,
};
