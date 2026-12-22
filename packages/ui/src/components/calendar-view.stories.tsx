import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { freeStretchesFromSpans } from "../lib/agenda-time.js";
import { slotRange } from "../lib/calendar-slot-pick.js";
import type {
	CalendarEventData,
	CalendarTaskData,
	CalendarViewId,
} from "./calendar-types.js";
import {
	CalendarView,
	CalendarViewContent,
	CalendarViewToolbar,
} from "./calendar-view.js";
import { Calendar } from "./ui/calendar.js";

const meta: Meta = {
	title: "Design System/Calendar/Calendar view",
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj;

const DAY = "2026-06-10";

const event = (
	id: string,
	calendarId: string,
	start: string,
	end: string,
	extra: Partial<CalendarEventData> = {},
): CalendarEventData => ({
	id,
	calendarId,
	title: id,
	start,
	end,
	allDay: !start.includes("T"),
	location: "",
	notes: "",
	attendees: [],
	myRsvp: "accepted",
	threadId: "",
	threadSubject: "",
	timeZone: "UTC",
	zoneCertainty: "explicit",
	recurrenceRule: "",
	seriesId: "",
	seriesException: false,
	status: "confirmed",
	...extra,
});

const EVENTS: CalendarEventData[] = [
	event("Offsite", "c2", "2026-06-11", "2026-06-13"),
	event("Standup", "c1", `${DAY}T09:00:00Z`, `${DAY}T09:15:00Z`, {
		recurrenceRule: "Every weekday",
	}),
	event("Roadmap review", "c1", `${DAY}T10:00:00Z`, `${DAY}T11:30:00Z`, {
		location: "Room Zuid",
		threadId: "thread",
	}),
	event("Dentist", "c3", `${DAY}T10:30:00Z`, `${DAY}T11:15:00Z`),
	event("Budget", "c4", "2026-06-09T13:00:00Z", "2026-06-09T14:00:00Z", {
		myRsvp: "tentative",
	}),
	event("Tour", "c5", "2026-06-12T15:00:00Z", "2026-06-12T16:30:00Z", {
		myRsvp: "declined",
	}),
	event("Call", "c6", "2026-06-08T16:00:00Z", "2026-06-08T17:00:00Z", {
		zoneCertainty: "ambiguous",
	}),
];

const TASKS: CalendarTaskData[] = [
	{
		calendarTaskId: "task",
		calendarId: "c3",
		title: "Send the numbers",
		due: `${DAY}T15:00:00Z`,
		allDay: false,
		completed: false,
	},
];

const COLORS = {
	c1: "cal-1",
	c2: "cal-2",
	c3: "cal-3",
	c4: "cal-4",
	c5: "cal-5",
	c6: "cal-6",
} as const;

const DRAFT = {
	range: slotRange(DAY, 13 * 60, 14 * 60),
	title: "",
	unsaved: false,
};

const FREE = freeStretchesFromSpans(DAY, [{ from: 9 * 60, to: 12 * 60 }]);

const nothing = () => undefined;

function Shown({ initial }: { initial: CalendarViewId }) {
	const [view, setView] = useState(initial);
	return (
		<CalendarView
			className="h-dvh"
			view={view}
			onChangeView={setView}
			date={DAY}
			timeZone="UTC"
			events={EVENTS}
			tasks={view === "agenda" ? undefined : TASKS}
			free={view === "agenda" ? FREE : undefined}
			draft={view === "week" ? DRAFT : undefined}
			colorByCalendarId={COLORS}
			onSelectEvent={nothing}
			onPickRange={nothing}
			onOpenDay={() => setView("day")}
		>
			<CalendarViewToolbar
				weekNumber={24}
				onPrev={nothing}
				onNext={nothing}
				onToday={nothing}
			/>
			<CalendarViewContent />
		</CalendarView>
	);
}

/** Every calendar colour, a draft, a task and each answer to an invitation. */
export const Week: Story = { render: () => <Shown initial="week" /> };
export const Month: Story = { render: () => <Shown initial="month" /> };
export const Year: Story = { render: () => <Shown initial="year" /> };
export const Agenda: Story = { render: () => <Shown initial="agenda" /> };

export const MonthPicker: Story = {
	render: () => (
		<Calendar
			mode="single"
			ISOWeek
			showWeekNumber
			defaultMonth={new Date(2026, 5, 10)}
			selected={new Date(2026, 5, 10)}
			className="m-4"
		/>
	),
};

const calls = {
	onMoveEvent: fn(),
	onPickRange: fn(),
	onSelectEvent: fn(),
	onSelectTask: fn(),
	onToggleTask: fn(),
	onOpenDay: fn(),
	onChangeView: fn(),
};

/** One view whose every answer is recorded, in a zone whose clocks change. */
const recorded = (
	view: CalendarViewId,
	date: string,
	events: CalendarEventData[] = [],
): Pick<Story, "tags" | "render"> => ({
	tags: ["!dev"],
	render: () => (
		<CalendarView
			className="h-dvh"
			view={view}
			date={date}
			timeZone="Europe/Amsterdam"
			events={events}
			tasks={TASKS}
			colorByCalendarId={COLORS}
			canMove={() => true}
			{...calls}
		/>
	),
});

const centre = (element: Element) => {
	const { left, top, width, height } = element.getBoundingClientRect();
	return { clientX: left + width / 2, clientY: top + height / 2 };
};

const drag = (chip: Element, by: { x: number; y: number }) => {
	const from = centre(chip);
	const to = { clientX: from.clientX + by.x, clientY: from.clientY + by.y };
	return userEvent.pointer([
		{ keys: "[MouseLeft>]", target: chip, coords: from },
		{ target: chip, coords: to },
		{ keys: "[/MouseLeft]", target: chip, coords: to },
	]);
};

/** The arrows walk the empty slots and Enter picks one, as a drag does. */
export const SlotPickedByKeyboard: Story = {
	...recorded("week", DAY),
	play: async ({ canvasElement }) => {
		within(canvasElement)
			.getByRole("application", { name: "Time grid" })
			.focus();
		await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}{Enter}");
		await expect(calls.onPickRange.mock.calls).toEqual([
			[
				expect.objectContaining({
					date: "2026-06-09",
					startTime: expect.stringMatching(/:15$/),
					allDay: false,
				}),
			],
		]);
	},
};

/** A task is completed from the keyboard without opening it. */
export const TaskTickedByKeyboard: Story = {
	...recorded("week", DAY),
	play: async ({ canvasElement }) => {
		within(canvasElement)
			.getByRole("checkbox", { name: "Send the numbers" })
			.focus();
		await userEvent.keyboard(" ");
		await expect(calls.onToggleTask.mock.calls).toEqual([["task"]]);
		await expect(calls.onSelectTask).not.toHaveBeenCalled();
	},
};

/** A timed event let go over the all-day lane stays what it was. */
export const DropRefused: Story = {
	...recorded("week", DAY, EVENTS),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const chip = canvas.getByRole("button", { name: /^Budget,/ });
		const lane = canvasElement.querySelector(
			"[data-slot=event-calendar-all-day-cell]",
		);
		if (!lane) throw new Error("the week has no all-day lane");
		await drag(chip, {
			x: 0,
			y: centre(lane).clientY - centre(chip).clientY,
		});
		await expect(calls.onMoveEvent).not.toHaveBeenCalled();
		await drag(chip, { x: 0, y: 64 });
		await expect(calls.onMoveEvent.mock.calls).toEqual([
			[
				"Budget",
				expect.objectContaining({ startTime: "16:00", endTime: "17:00" }),
			],
		]);
		await expect(calls.onSelectEvent).not.toHaveBeenCalled();
	},
};

/** Two days stay two days when they leave the weekend the clocks change on. */
export const DaysMovedOffClockChange: Story = {
	...recorded("month", "2026-03-28", [
		event("Fair", "c2", "2026-03-28", "2026-03-30"),
	]),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const cell = (name: string) =>
			centre(canvas.getByRole("gridcell", { name: new RegExp(name) }));
		await drag(canvas.getByRole("button", { name: /^Fair,/ }), {
			x: 0,
			y: cell("21 March").clientY - cell("28 March").clientY,
		});
		await expect(calls.onMoveEvent.mock.calls).toEqual([
			[
				"Fair",
				expect.objectContaining({ date: "2026-03-21", endDate: "2026-03-22" }),
			],
		]);
	},
};

/** A day in the year is one move: the day view on that date. */
export const DayPickedInYear: Story = {
	...recorded("year", DAY),
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", {
				name: /Wednesday.*June 10.*2026|Wednesday 10 June 2026/,
			}),
		);
		await expect(calls.onOpenDay.mock.calls).toEqual([[DAY]]);
		await expect(calls.onChangeView).not.toHaveBeenCalled();
	},
};
