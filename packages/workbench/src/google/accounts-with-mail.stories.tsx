import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accounts } from "./Accounts";

const meta = {
	title: "Playground/Proposed/Google/Accounts, later with mail",
	tags: ["proposed"],
	component: Accounts,
	args: { mail: "google", sorter: "no" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Accounts>;
export default meta;

type Story = StoryObj<typeof meta>;

export const CalendarAndMail: Story = {};

export const MayAnotherCompanySort: Story = { args: { asks: "sorter" } };

export const AppPassword: Story = { args: { mail: "app password" } };
