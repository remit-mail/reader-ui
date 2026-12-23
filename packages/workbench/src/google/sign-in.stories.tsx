import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	Added,
	AskSorter,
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

export const AccountCalendarOnly: Story = {
	name: "1 Pick an account, calendar only",
	render: () => <PickAccount offered={["Calendar"]} />,
};

export const Account: Story = {
	name: "1 Pick an account, calendar and mail",
	render: () => <PickAccount offered={["Mail", "Calendar"]} />,
};

export const GoogleCalendarOnly: Story = {
	name: "2 Sign in, calendar only",
	render: () => <ChooseServices offered={["Calendar"]} />,
};

export const Google: Story = {
	name: "2 Sign in, calendar and mail",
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

export const DoneCalendarOnly: Story = {
	name: "4 Added, calendar only",
	render: () => <Added services={["Calendar"]} />,
};

export const Done: Story = {
	name: "4 Added, calendar and mail",
	render: () => <Added services={["Mail", "Calendar"]} />,
};

export const NoCalendar: Story = {
	name: "A box at Google left open",
	render: () => <BoxLeftOpen mailCameIn />,
};

export const NothingShared: Story = {
	name: "A box at Google left open, calendar only",
	render: () => <BoxLeftOpen mailCameIn={false} />,
};

export const Other: Story = {
	name: "Another account picked at Google",
	render: () => <OtherAccount />,
};
