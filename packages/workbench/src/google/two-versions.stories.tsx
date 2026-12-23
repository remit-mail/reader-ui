import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarPage } from "./CalendarPage";
import {
	bothChanged,
	cantTell,
	deletedAtGoogle,
	deletedHere,
	repeating,
	titleAndNotes,
} from "./changes";
import { CHOIR, LUNCH, SWIMMING } from "./family";
import { opened } from "./opened";

const meta = {
	title: "Playground/Proposed/Google/Two versions",
	tags: ["proposed"],
	component: CalendarPage,
	args: { events: [SWIMMING, LUNCH, CHOIR] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CalendarPage>;
export default meta;

type Story = StoryObj<typeof meta>;

export const BothChanged: Story = opened(bothChanged);

export const CannotTell: Story = opened(cantTell);

export const TitleAndNotes: Story = opened(titleAndNotes);

export const RepeatingBothChanged: Story = opened(repeating);

export const DeletedAtGoogle: Story = opened(deletedAtGoogle);

export const DeletedHere: Story = opened(deletedHere);
