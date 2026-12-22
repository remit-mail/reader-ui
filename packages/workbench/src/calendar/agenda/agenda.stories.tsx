import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, fn, userEvent, within } from "storybook/test";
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

const pickView = async (canvasElement: HTMLElement, name: RegExp) => {
	await userEvent.click(
		await within(canvasElement).findByRole("button", { name: "View" }),
	);
	await userEvent.click(
		await within(document.body).findByRole("menuitem", { name }),
	);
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
		await pickView(canvasElement, /^Week/);
		await expect(await canvas.findByText("Week 24")).toBeVisible();
		await expect(
			await canvas.findByRole("group", { name: "Wednesday 10 June 2026" }),
		).toBeVisible();
		await expect(canvas.getByRole("checkbox", { name: "Home" })).toBeChecked();
		await expect(
			canvas.getByRole("checkbox", { name: "Northwind" }),
		).not.toBeChecked();
	},
};

const network = { eventsFail: true, taskRead: fn() };

/** The agenda lists no tasks: a failed task read is not its error to show or retry. */
export const RetriedWithoutTasks: Story = {
	name: "Retried without tasks",
	tags: ["!dev"],
	args: { url: `/calendar/week/${STORY_DATE}` },
	beforeEach: () => {
		network.eventsFail = true;
	},
	parameters: {
		msw: {
			handlers: [
				http.get("/api/calendar-tasks", () => {
					network.taskRead();
					return HttpResponse.error();
				}),
				http.get("/api/calendar-events", () =>
					network.eventsFail ? HttpResponse.error() : undefined,
				),
				...mailHandlers(world),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Couldn't load this week");
		await expect(network.taskRead).toHaveBeenCalled();
		await pickView(canvasElement, /^Agenda/);
		await canvas.findByText("Couldn't load these days");
		network.taskRead.mockClear();
		network.eventsFail = false;
		await userEvent.click(canvas.getByRole("button", { name: "Retry" }));
		await expect(
			await canvas.findByRole("button", { name: /^Roadmap review,/ }),
		).toBeVisible();
		await expect(network.taskRead).not.toHaveBeenCalled();
	},
};
