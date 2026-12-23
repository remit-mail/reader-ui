import type { Meta, StoryObj } from "@storybook/react-vite";
import { screen, userEvent } from "storybook/test";
import { CalendarPage } from "./CalendarPage";
import { waiting } from "./changes";
import { CHOIR, LUNCH, PICNIC, SWIMMING } from "./family";
import { opened } from "./opened";

const meta = {
	title: "Playground/Proposed/Google/Opened event",
	tags: ["proposed"],
	component: CalendarPage,
	args: { events: [SWIMMING, LUNCH, CHOIR] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarPage>;
export default meta;

type Story = StoryObj<typeof meta>;

export const OnItsWay: Story = opened(waiting);

export const WaitsForSignIn: Story = {
	args: { ...opened(waiting).args, signInEnded: true },
};

export const SomebodyElsesEvent: Story = {
	args: { events: [SWIMMING, PICNIC], open: { eventId: "picnic" } },
};

export const DeleteSomebodyElsesEvent: Story = {
	args: SomebodyElsesEvent.args,
	play: async () => {
		await userEvent.click(
			await screen.findByRole("button", { name: "Delete" }),
		);
	},
};

export const CalendarToLookAt: Story = {
	args: { open: { eventId: "classroom" } },
};
