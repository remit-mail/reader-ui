import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import { Accounts } from "./Accounts";

const meta = {
	title: "Playground/Proposed/Google/Accounts",
	tags: ["proposed"],
	component: Accounts,
	args: { mail: "google", signIn: "works" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Accounts>;
export default meta;

type Story = StoryObj<typeof meta>;

export const CalendarOnly: Story = { args: { mail: "none" } };

export const CalendarAndMail: Story = {
	args: { on: ["Mail", "Calendar"], sorter: "no" },
};

export const CalendarNotAddedYet: Story = { args: { on: ["Mail"] } };

export const CalendarTurnedOff: Story = {
	args: { on: ["Mail"], shared: ["Mail", "Calendar"] },
};

export const AppPassword: Story = {
	args: { mail: "app password", signIn: "none" },
};

export const AppPasswordAndCalendar: Story = {
	args: { mail: "app password" },
};

export const SignInEnded: Story = {
	args: { signIn: "ended", on: ["Mail", "Calendar"], openChanges: 2 },
};

export const SignInEndedMailStillWorks: Story = {
	args: { mail: "app password", signIn: "ended", openChanges: 1 },
};

export const StopUsingTheCalendar: Story = {
	args: { mail: "app password", openChanges: 2 },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Stop using it" }),
		);
	},
};

export const RemoveAccount: Story = {
	args: { on: ["Mail", "Calendar"], openChanges: 3, removing: true },
};
