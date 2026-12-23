import type { Meta, StoryObj } from "@storybook/react-vite";
import { ALICE, ALICE_WORK } from "./family";
import { BeforeGoogle, PickAccount } from "./SignIn";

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
	name: "2 Before Google",
	render: () => <BeforeGoogle />,
};

export const Again: Story = {
	name: "Sign in again",
	render: () => <BeforeGoogle task="Sign in again" account={ALICE} />,
};

export const BoxWithoutTick: Story = {
	name: "Back: a box without a tick",
	render: () => (
		<BeforeGoogle
			account={ALICE}
			wrong="Google didn't share your calendar. A box had no tick."
		/>
	),
};

export const OtherAccount: Story = {
	name: "Back: another account",
	render: () => (
		<BeforeGoogle
			task="Sign in again"
			account={ALICE}
			wrong={`You chose ${ALICE_WORK}. Remit needs ${ALICE}.`}
		/>
	),
};

export const Stopped: Story = {
	name: "Back: stopped at Google",
	render: () => (
		<BeforeGoogle wrong="You stopped at Google. Nothing changed in Remit." />
	),
};
