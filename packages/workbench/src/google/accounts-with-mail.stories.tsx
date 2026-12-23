import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accounts } from "./Accounts";

const meta = {
	title: "Playground/Proposed/Google/Accounts, later with mail",
	tags: ["proposed"],
	component: Accounts,
	args: {
		mail: "google",
		signIn: "works",
		on: ["Mail", "Calendar"],
		mailOffered: true,
	},
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Accounts>;
export default meta;

type Story = StoryObj<typeof meta>;

export const CalendarAndMail: Story = { args: { sorter: "no" } };

export const MayAnotherCompanySort: Story = {
	args: { sorter: "no", asks: "sorter" },
};

export const CalendarNotAddedYet: Story = { args: { on: ["Mail"] } };

export const CalendarTurnedOff: Story = {
	args: { on: ["Mail"], shared: ["Mail", "Calendar"] },
};

export const AppPassword: Story = {
	args: { mail: "app password", signIn: "none" },
};

export const SignInEnded: Story = {
	args: { signIn: "ended", openChanges: 2 },
};
