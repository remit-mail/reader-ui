import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { isoDate } from "@/lib/calendar-route";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	calendarStoryData,
	STORY_DATE,
	STORY_WEEK,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const world = mailWorld(calendarStoryData);

const meta = {
	title: "Calendar/Screen",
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
	const toolbar = await page().findByRole("toolbar", { name: "Calendar" });
	const title = within(toolbar).getByRole("heading", { level: 1 });
	await expect(title).toHaveTextContent(/Wednesday.*June.*2026/);
	await expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
	await expect(
		await page().findByRole("button", { name: /^Roadmap review,/ }),
	).toBeVisible();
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
		await expect(
			await page().findByRole("link", { name: "Open Wednesday 10 June 2026" }),
		).toBeVisible();
		await expect(page().getByRole("button", { name: /^Retro,/ })).toBeVisible();
	},
};

export const Year: Story = {
	args: { url: `/calendar/year/${STORY_DATE}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("region", { name: "January 2026" }),
		).toBeVisible();
		await expect(
			canvas.getByRole("region", { name: "December 2026" }),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", {
				name: /Wednesday.*June.*2026, 2 events/,
			}),
		).toBeVisible();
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

/** The small month marks the week the address moved to, not the first one. */
export const WeekPicked: Story = {
	name: "Week picked in the small month",
	tags: ["!dev"],
	args: { url: `${STORY_WEEK}#sidebar` },
	play: async () => {
		const side = await page().findByRole("region", {
			name: "Calendar side pane",
		});
		await userEvent.click(
			within(side).getByRole("button", { name: /June 17/ }),
		);
		await expect(await page().findByText("Week 25")).toBeVisible();
		await expect(
			within(side)
				.getAllByRole("gridcell", { selected: true })
				.map((cell) => cell.textContent),
		).toEqual(["15", "16", "17", "18", "19", "20", "21"]);
	},
};

/** Today is the one day the small month fills, whatever week is on screen. */
export const TodayInWeek: Story = {
	name: "Today in the small month",
	tags: ["!dev"],
	args: { url: `/calendar/week/${isoDate(new Date())}#sidebar` },
	play: async () => {
		const side = await page().findByRole("region", {
			name: "Calendar side pane",
		});
		const filled = within(side)
			.getAllByRole("button")
			.filter((day) =>
				day.matches(
					"[data-selected-single=true], [data-range-start=true], [data-range-end=true]",
				),
			);
		await expect(filled.map((day) => day.textContent)).toEqual([
			String(new Date().getDate()),
		]);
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
