import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	calendarStoryData,
	calendars,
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

const HOME = "33333333-3333-4333-8333-333333333333";

/** The view menu keeps the day and the ticked calendars the reader left with. */
export const SwitchedToWeek: Story = {
	name: "Switched to week",
	tags: ["!dev"],
	args: {
		url: `/calendar/agenda/${STORY_DATE}?calendarId=${HOME}#sidebar`,
	},
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					...calendarStoryData,
					calendars: [
						...calendars,
						{ ...calendars[0], calendarId: HOME, displayName: "Home" },
					],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("button", { name: "View" }));
		await userEvent.click(
			await within(document.body).findByRole("menuitem", { name: /^Week/ }),
		);
		await expect(await canvas.findByText("Week 24")).toBeVisible();
		await expect(
			canvas.getByRole("group", { name: "Wednesday 10 June 2026" }),
		).toBeVisible();
		await expect(canvas.getByRole("checkbox", { name: "Home" })).toBeChecked();
		await expect(
			canvas.getByRole("checkbox", { name: "Northwind" }),
		).not.toBeChecked();
	},
};
