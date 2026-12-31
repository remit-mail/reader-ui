import { CheckAgainPanel } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
	title: "Mail/Spam & rescue",
	component: CheckAgainPanel,
	parameters: { layout: "centered" },
} satisfies Meta<typeof CheckAgainPanel>;
export default meta;

type Story = StoryObj<typeof meta>;

/** What it could not check goes to the page banner. */
export const CheckAgainRunning: Story = {
	args: { checked: 20, total: 35, onStop: () => undefined },
};
