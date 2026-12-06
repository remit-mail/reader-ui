import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";
import {
	calendars,
	fortnight,
	roadmapResource,
	STORY_DATE,
	STORY_WEEK,
	standupResource,
} from "./calendar-story-fixtures";

const world = mailWorld({
	calendars,
	calendarEvents: fortnight,
	calendarResources: [roadmapResource, standupResource],
});

const meta = {
	title: "Playground/Shipped/Calendar/Screen",
	component: AppStory,
	args: { url: STORY_WEEK },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
	globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);
const dayUrl = `/calendar/day/${STORY_DATE}`;

const expectDayView = async () => {
	const grid = within(await page().findByTestId("calendar-grid"));
	await expect(grid.getByRole("grid", { name: "Time grid" })).toBeVisible();
	await expect(
		grid.getByRole("button", { name: /Wednesday.*June.*2026/ }),
	).toBeVisible();
	await expect(
		grid.queryByRole("button", { name: /Thursday.*June.*2026/ }),
	).toBeNull();
	await expect(await grid.findByText("Roadmap review")).toBeVisible();
};

export const Idle: Story = {
	name: "Idle",
	args: { url: `${STORY_WEEK}#sidebar` },
	play: async () => {
		const toolbar = await page().findByRole("toolbar", { name: "Calendar" });
		await expect(within(toolbar).getByText("June 2026")).toBeVisible();
		await expect(within(toolbar).getByText("Week 24")).toBeVisible();
		await expect(
			(await page().findAllByText("Roadmap review"))[0],
		).toBeVisible();
		await expect(
			page().queryByText("Pick an event to read it here."),
		).toBeNull();
	},
};

export const Day: Story = {
	args: { url: dayUrl },
	play: expectDayView,
};

export const Month: Story = {
	args: { url: `/calendar/month/${STORY_DATE}` },
	play: async () => {
		const grid = within(await page().findByTestId("calendar-grid"));
		await expect(
			grid.getByRole("link", { name: "Open Wednesday, 10 June 2026" }),
		).toBeVisible();
		await expect(await grid.findByText("Retro")).toBeVisible();
	},
};

export const Year: Story = {
	args: { url: `/calendar/year/${STORY_DATE}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("heading", { name: "January 2026" }),
		).toBeVisible();
		await expect(
			canvas.getByRole("heading", { name: "December 2026" }),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", {
				name: /Wednesday.*June.*2026, 2 events/,
			}),
		).toBeVisible();
	},
};

export const Agenda: Story = {
	args: { url: `/calendar/agenda/${STORY_DATE}` },
	play: async () => {
		const toolbar = await page().findByRole("toolbar", { name: "Calendar" });
		await expect(
			within(toolbar).getByRole("button", { name: "Next agenda" }),
		).toBeVisible();
		const agenda = within(await page().findByTestId("agenda-strip"));
		await expect(await agenda.findByText("Roadmap review")).toBeVisible();
	},
};

export const LoadFailed: Story = {
	name: "Load failed",
	tags: ["!dev"],
	parameters: {
		msw: { handlers: mailHandlers(world, { calendarEvents: "fails" }) },
	},
	play: async () => {
		const alert = await page().findByRole("alert");
		await expect(
			within(alert).getByText("Couldn't load this week"),
		).toBeVisible();
		await expect(
			within(alert).getByRole("button", { name: "Retry" }),
		).toBeVisible();
		await expect(
			within(alert).getByRole("link", { name: "Report an issue" }),
		).toBeVisible();
		await expect(page().getByRole("button", { name: "Today" })).toBeEnabled();
	},
};

export const SidePaneClosed: Story = {
	name: "Side pane closed",
	tags: ["!dev"],
	args: { url: `${STORY_WEEK}#sidebar` },
	play: async () => {
		const toolbar = await page().findByRole("toolbar", { name: "Calendar" });
		const hamburger = within(toolbar).getByRole("button", {
			name: "Side pane",
		});
		await expect(
			await page().findByRole("region", { name: "Calendar side pane" }),
		).toBeVisible();
		await userEvent.click(hamburger);
		await waitFor(() =>
			expect(hamburger).toHaveAttribute("aria-expanded", "false"),
		);
		await expect(
			page().queryByRole("region", { name: "Calendar side pane" }),
		).toBeNull();
		await expect(
			page().getByRole("button", { name: "New event" }),
		).toBeVisible();
	},
};

export const CalendarListFailed: Story = {
	name: "Calendar list failed",
	tags: ["!dev"],
	args: { url: `${STORY_WEEK}#sidebar` },
	parameters: {
		msw: { handlers: mailHandlers(world, { calendars: "fails" }) },
	},
	play: async () => {
		const side = await page().findByRole("region", {
			name: "Calendar side pane",
		});
		const alert = await within(side).findByRole("alert");
		await expect(
			within(alert).getByText("Couldn't load your calendars"),
		).toBeVisible();
		await expect(
			within(alert).getByRole("button", { name: "Retry" }),
		).toBeVisible();
		await expect(
			within(alert).getByRole("link", { name: "Report an issue" }),
		).toBeVisible();
	},
};

export const PhoneDay: Story = {
	name: "Phone day",
	args: { url: dayUrl },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await expectDayView();
		await expect(
			page().getByRole("navigation", { name: "Apps" }),
		).toBeVisible();
		await expect(
			page().getByRole("button", { name: "New event" }),
		).toBeVisible();
	},
};
