import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	calendarStoryData,
	STORY_DATE,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const world = mailWorld(calendarStoryData);

const meta = {
	title: "Calendar/Agenda",
	component: AppStory,
	args: { url: `/calendar/agenda/${STORY_DATE}` },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The 30 days from the one the address names. */
export const Populated: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("button", { name: /^Roadmap review,/ }),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: /^Standup,/ }),
		).toBeVisible();
	},
};

/** An unanswered week must not read as a week with nothing booked in it. */
export const LoadingWeeks: Story = {
	parameters: {
		msw: { handlers: mailHandlers(world, { calendarEvents: "holds" }) },
	},
	play: async ({ canvasElement }) => {
		await expect(
			await within(canvasElement).findByRole("status", {
				name: "Loading the calendar",
			}),
		).toBeVisible();
	},
};

/** Neither must a week whose read failed. */
export const RefusedRead: Story = {
	parameters: {
		msw: { handlers: mailHandlers(world, { calendarEvents: "fails" }) },
	},
	play: async ({ canvasElement }) => {
		await expect(
			await within(canvasElement).findByText("Couldn't load these days"),
		).toBeVisible();
	},
};
