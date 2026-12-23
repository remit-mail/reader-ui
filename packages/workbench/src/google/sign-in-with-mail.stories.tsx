import type { Meta, StoryObj } from "@storybook/react-vite";
import { ALICE } from "./family";
import { AskSorter, BeforeGoogle, PickAccount } from "./SignIn";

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
	name: "2 Before Google",
	render: () => <BeforeGoogle offered={["Mail", "Calendar"]} />,
};

export const NothingTicked: Story = {
	name: "2 Nothing ticked",
	render: () => <BeforeGoogle offered={["Mail", "Calendar"]} refused />,
};

export const Sorter: Story = {
	name: "3 May another company sort the mail",
	render: () => <AskSorter />,
};

export const BoxWithoutTick: Story = {
	name: "Back: a box without a tick",
	render: () => (
		<BeforeGoogle
			offered={["Mail", "Calendar"]}
			account={ALICE}
			wrong="Google didn't share your calendar. A box had no tick."
		/>
	),
};
