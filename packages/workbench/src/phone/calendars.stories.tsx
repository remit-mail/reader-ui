import { clockAt } from "@remit/test-dom/clock";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Calendars, DAY } from "./Calendars";

const meta = {
	title: "Playground/Proposed/Phone/Calendars",
	tags: ["proposed"],
	component: Calendars,
	args: { way: "list" },
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: clockAt(`${DAY}T10:05:00Z`),
} satisfies Meta<typeof Calendars>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const List: Story = { args: { open: true } };

export const MonthAndList: Story = {
	args: { way: "month-and-list", open: true },
};
