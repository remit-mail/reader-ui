import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import { Accounts } from "./Accounts";

const meta = {
	title: "Playground/Proposed/Google/Accounts",
	tags: ["proposed"],
	component: Accounts,
	args: { mail: "app password", signIn: "works" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Accounts>;
export default meta;

type Story = StoryObj<typeof meta>;

export const CalendarOnly: Story = { args: { mail: "none" } };

export const AppPassword: Story = { args: { signIn: "none" } };

export const AppPasswordAndCalendar: Story = {};

export const SignInEnded: Story = {
	args: { signIn: "ended", openChanges: 1 },
};

export const StopUsingTheCalendar: Story = {
	args: { openChanges: 2 },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Stop using it" }),
		);
	},
};

export const RemoveAccount: Story = {
	args: { mail: "none", openChanges: 3, asks: "remove" },
};
