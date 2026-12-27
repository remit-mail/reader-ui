import { clockAt } from "@remit/test-dom/clock";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { heldAddressSearch } from "@/mocks/story-frame/address-search";
import {
	calendarStoryData,
	roadmap,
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

/** The card finds its block through the calendar view, and throws outside it. */
const openNewEvent = async () => {
	await userEvent.click(
		await page().findByRole("button", { name: "New event" }),
	);
	const card = await page().findByRole("dialog", { name: "New event" });
	await waitFor(() => expect(card).toBeVisible());
	return card;
};

export const Idle: Story = {
	name: "Idle",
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

export const PhoneCalendars: Story = {
	name: "Phone calendars",
	args: { url: `${dayUrl}#nav` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		const sheet = await page().findByRole("dialog", { name: "Calendars" });
		await expect(
			await within(sheet).findByRole("region", { name: "My calendars" }),
		).toBeVisible();
	},
};

/** The small month marks the week the address moved to, not the first one. */
export const WeekPicked: Story = {
	name: "Week picked in the small month",
	tags: ["!dev"],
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

/** Today is filled in the small month, also when another week is on screen. */
export const TodayInAnotherWeek: Story = {
	name: "Today beside another week",
	tags: ["!dev"],
	args: { url: "/calendar/week/2026-06-17" },
	beforeEach: clockAt(`${STORY_DATE}T09:00:00+02:00`),
	play: async () => {
		const side = await page().findByRole("region", {
			name: "Calendar side pane",
		});
		const days = (state: string) =>
			within(side)
				.getAllByRole("button")
				.filter((day) => day.matches(state))
				.map((day) => day.textContent);
		await expect(
			days(
				"[data-selected-single=true], [data-range-start=true], [data-range-end=true]",
			),
		).toEqual(["10"]);
		await expect(days("[data-range-middle=true]")).toEqual([
			"15",
			"16",
			"17",
			"18",
			"19",
			"20",
			"21",
		]);
	},
};

export const CalendarListFailed: Story = {
	name: "Calendar list failed",
	tags: ["!dev"],
	parameters: {
		msw: { handlers: mailHandlers(world, { calendars: "fails" }) },
	},
	play: async () => {
		const alert = await page().findByRole("alert");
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
		await expect(page().getByText("All day")).not.toBeVisible();
		await expect(
			page().getByRole("navigation", { name: "Sections" }),
		).toBeVisible();
		await expect(
			page().getByRole("button", { name: "New event" }),
		).toBeVisible();
	},
};

/** The row for the whole day is there once the day has something in it. */
export const PhoneAllDay: Story = {
	name: "Phone all day",
	args: { url: dayUrl },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					...calendarStoryData,
					calendarEvents: [
						{
							...roadmap,
							summary: "Office closed",
							start: STORY_DATE,
							end: "2026-06-11",
							allDay: true,
						},
					],
				}),
			),
		},
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await expect(
			await page().findByRole("button", { name: /^Office closed,/ }),
		).toBeVisible();
		await expect(page().getByText("All day")).toBeVisible();
	},
};

export const NewEvent: Story = {
	name: "New event",
	play: async () => {
		await openNewEvent();
	},
};

/** Drags an hour down from a slot. A press on the grid takes the focus, as a mouse's does. */
const dragHour = async (dayIndex: number, hour: number) => {
	const grid = await page().findByRole("application", { name: "Time grid" });
	const { left, top, width, height } = grid.getBoundingClientRect();
	const clientX = left + (width * (dayIndex + 0.5)) / 7;
	const yAt = (hours: number) => top + (height * hours) / 24 + 2;
	const slot = document.elementFromPoint(clientX, yAt(hour));
	if (!slot || !grid.contains(slot)) throw new Error("the slot is covered");
	const send = (type: string, clientY: number) =>
		fireEvent(
			slot,
			new PointerEvent(type, {
				bubbles: true,
				clientX,
				clientY,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
			}),
		);
	await send("pointerdown", yAt(hour));
	grid.focus();
	await send("pointermove", yAt(hour + 1));
	await send("pointerup", yAt(hour + 1));
	return page().findByRole("dialog", { name: "New event" });
};

/** The cursor starts in the title, and stays in its field when the event moves. */
export const DraggedEvent: Story = {
	name: "Dragged event",
	tags: ["!dev"],
	play: async () => {
		const first = await dragHour(4, 10);
		await userEvent.keyboard("Night train");
		await expect(
			within(first).getByRole("textbox", { name: "Title" }),
		).toHaveValue("Night train");
		await userEvent.keyboard("{Escape}");
		await expect(
			page().getByRole("application", { name: "Time grid" }),
		).toHaveFocus();

		const second = await dragHour(1, 10);
		const location = within(second).getByRole("textbox", { name: "Location" });
		await userEvent.click(location);
		await dragHour(5, 11);
		await expect(location).toHaveFocus();
		await userEvent.click(
			within(second).getByRole("button", { name: "More options" }),
		);
		const sidebar = await page().findByRole("complementary", { name: "Event" });
		await waitFor(() =>
			expect(
				within(sidebar).getByRole("textbox", { name: "Location" }),
			).toHaveFocus(),
		);
	},
};

/** A press beside the card closes it without a question, typed or not. */
const closesOnPress = async (name: string) => {
	const card = await openNewEvent();
	await userEvent.type(
		within(card).getByRole("textbox", { name: "Title" }),
		"Night train",
	);
	await userEvent.click(
		page().queryByRole("link", { name }) ??
			page().getByRole("button", { name }),
	);
	await waitFor(() => expect(page().queryByRole("dialog")).toBeNull());
};

export const TypedEvent: Story = {
	name: "Typed event",
	tags: ["!dev"],
	play: async () => {
		await closesOnPress("Next week");
		await expect(await page().findByText("Week 25")).toBeVisible();
		await closesOnPress("Mail");
		await waitFor(() =>
			expect(page().queryByRole("toolbar", { name: "Calendar" })).toBeNull(),
		);
	},
};

export const TabletTypedEvent: Story = {
	...TypedEvent,
	name: "Tablet typed event",
	globals: { viewport: { value: "tablet", isRotated: false } },
};

/** The sheet covers the bar, so the toolbar and the day are left to press. */
export const PhoneTypedEvent: Story = {
	name: "Phone typed event",
	tags: ["!dev"],
	args: { url: dayUrl },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await closesOnPress("Next day");
		await expect(
			await page().findByRole("heading", { level: 1, name: /June 11/ }),
		).toBeVisible();
	},
};

/** A day behind the card opens, and the card doesn't stay with another date. */
export const PhoneMonthTypedEvent: Story = {
	name: "Phone month typed event",
	tags: ["!dev"],
	args: { url: `/calendar/month/${STORY_DATE}` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: () => closesOnPress("Open Saturday 6 June 2026"),
};

/** A day is its dots. A tap on it lists the day, and an empty one opens. */
export const PhoneMonth: Story = {
	name: "Phone month",
	args: { url: `/calendar/month/${STORY_DATE}` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "2 entries" }),
		);
		const list = await page().findByRole("dialog", {
			name: /^Wednesday/,
		});
		await waitFor(() =>
			expect(
				within(list).getByRole("button", { name: /^Roadmap review,/ }),
			).toBeVisible(),
		);
		await expect(within(list).getByText("Standup")).toBeVisible();
		await userEvent.click(
			within(list).getByRole("link", { name: /^Open Wednesday/ }),
		);
		await expectDayView();
	},
};

/** The agenda lists what is planned, and neither free time nor totals. */
export const PhoneAgenda: Story = {
	name: "Phone agenda",
	args: { url: `/calendar/agenda/${STORY_DATE}` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: clockAt(`${STORY_DATE}T09:00:00+02:00`),
	play: async () => {
		await expect(
			await page().findByRole("button", { name: /Roadmap review/ }),
		).toBeVisible();
		await expect(
			page().queryByText(/free|booked|Next in/i, { selector: "span" }),
		).toBeNull();
	},
};

/** The sheet lies over the tab bar, which would otherwise cover its Save. */
export const PhoneNewEvent: Story = {
	name: "Phone new event",
	args: { url: dayUrl },
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		const sheet = await openNewEvent();
		const bar = page()
			.getByRole("navigation", { name: "Sections" })
			.getBoundingClientRect();
		await expect(bar.height).toBeGreaterThan(0);
		await waitFor(() =>
			expect(sheet).toContainElement(
				document.elementFromPoint(
					bar.x + bar.width / 2,
					bar.y + bar.height / 2,
				) as HTMLElement,
			),
		);
	},
};

const contacts = heldAddressSearch(world);

/**
 * The contacts for the last text go as soon as the text changes, and an arrow
 * and Enter leave the new text to wait for its own.
 */
export const GuestsStillLoading: Story = {
	name: "Guests still loading",
	tags: ["!dev"],
	parameters: { msw: { handlers: contacts.handlers } },
	beforeEach: contacts.answer,
	play: async () => {
		const card = within(await openNewEvent());
		const input = card.getByRole("combobox", { name: "Guests" });
		await userEvent.type(input, "ada");
		await page().findByRole("option", { name: /Ada Fennimore/ });

		contacts.hold();
		await userEvent.type(input, "grace", {
			initialSelectionStart: 0,
			initialSelectionEnd: 3,
		});
		await userEvent.keyboard("{ArrowDown}{Enter}{Enter}");
		await expect(input).toHaveValue("grace");
		await expect(card.queryByRole("list", { name: "Guests" })).toBeNull();

		// Half an address can read as a whole one, so it waits too.
		await userEvent.clear(input);
		await userEvent.type(input, "grace@example.o{ArrowDown}{Enter}{Enter}");
		await expect(input).toHaveValue("grace@example.o");

		contacts.answer();
		// A click, because the list may open on its first option for the early arrow.
		await userEvent.click(
			await page().findByRole("option", { name: /Grace Tollmere/ }),
		);
		await expect(card.getByRole("list", { name: "Guests" })).toHaveTextContent(
			/^Grace Tollmere$/,
		);
	},
};

const expectBlockAboveSheet = async () => {
	const sheet = await openNewEvent();
	// The day may still be loading when the sheet opens.
	const [block, grid] = await waitFor(() => {
		const drawn = document.querySelector(
			"[data-slot='event-calendar-event']:has([data-draft-block])",
		);
		const around = drawn?.closest("[data-slot='scroll-area-viewport']");
		if (!drawn || !around) throw new Error("the new event has no block");
		return [drawn, around];
	});
	await waitFor(() => {
		const { top, bottom } = block.getBoundingClientRect();
		expect(top).toBeGreaterThanOrEqual(grid.getBoundingClientRect().top);
		expect(bottom).toBeLessThanOrEqual(sheet.getBoundingClientRect().top);
	});
};

/** At three at night the grid opens at the morning, below the block. */
export const PhoneNewEventAtNight: Story = {
	name: "Phone new event at night",
	tags: ["!dev"],
	args: { url: "/calendar/day/2026-06-11" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: clockAt(`${STORY_DATE}T03:00:00+02:00`),
	play: expectBlockAboveSheet,
};

/** The grid ends at midnight, so without room below it the sheet hides the evening. */
export const PhoneNewEventInTheEvening: Story = {
	...PhoneNewEventAtNight,
	name: "Phone new event in the evening",
	tags: [],
	beforeEach: clockAt(`${STORY_DATE}T23:10:00+02:00`),
};
