import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";
import { freeStretchesFromSpans } from "../lib/agenda-time.js";
import { slotRange } from "../lib/calendar-slot-pick.js";
import type {
	CalendarDescriptor,
	CalendarEventData,
	CalendarTaskData,
	CalendarViewId,
} from "./calendar-types.js";
import { calendarColorIds } from "./calendar-types.js";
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

const CALENDARS: CalendarDescriptor[] = [
	["c1", "Work"],
	["c2", "Team"],
	["c3", "Home"],
	["c4", "Finance"],
	["c5", "Trips"],
	["c6", "Clients"],
].map(([id, name], index) => ({
	id,
	name,
	accountId: "account",
	accountLabel: "Account",
	color: calendarColorIds[index],
}));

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
			calendars={CALENDARS}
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
			calendars={CALENDARS}
			canMove={() => true}
			{...calls}
		/>
	),
});

const centre = (element: Element) => {
	const { left, top, width, height } = element.getBoundingClientRect();
	return { clientX: left + width / 2, clientY: top + height / 2 };
};

const MOUSE = 1;

const send = (
	target: Element,
	type: string,
	at: ReturnType<typeof centre>,
	pointerId = MOUSE,
) =>
	fireEvent(
		target,
		new PointerEvent(type, {
			...at,
			bubbles: true,
			cancelable: true,
			detail: 1,
			isPrimary: true,
			pointerId,
			pointerType: pointerId === MOUSE ? "mouse" : "touch",
		}),
	);

/** A drag up to its release. The click the browser sends after it is a separate call. */
const drag = async (from: Element, by: { x: number; y: number }) => {
	const start = centre(from);
	const end = {
		clientX: start.clientX + by.x,
		clientY: start.clientY + by.y,
	};
	await send(from, "pointerdown", start);
	await send(from, "pointermove", end);
	await send(from, "pointerup", end);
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

/** The clocks go back on this day, and every hour is still on its own line. */
export const ClocksGoBack: Story = {
	...recorded("day", "2026-10-25", [
		event("Brunch", "c1", "2026-10-25T10:00:00Z", "2026-10-25T11:00:00Z"),
		event("Night train", "c2", "2026-10-25T22:00:00Z", "2026-10-25T23:00:00Z"),
	]),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const column = canvas.getByRole("group", { name: /25 October/ });
		const lines = (name: RegExp) => {
			const block = canvas.getByRole("button", { name });
			return Math.round(
				(block.getBoundingClientRect().top -
					column.getBoundingClientRect().top) /
					64,
			);
		};
		await expect(lines(/^Brunch, 11:00/)).toBe(11);
		await expect(lines(/^Night train, 23:00/)).toBe(23);
		await drag(column, { x: 0, y: 64 });
		canvas.getByRole("application", { name: "Time grid" }).focus();
		await userEvent.keyboard("{ArrowDown>100/}");
		await expect(
			canvasElement.querySelector("[data-slot=event-calendar-slot-draft]"),
		).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect(calls.onPickRange.mock.calls).toEqual([
			[expect.objectContaining({ startTime: "12:00", endTime: "13:00" })],
			[expect.objectContaining({ startTime: "23:00", endTime: "00:00" })],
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

/** A press on a checkbox in the "+N more" list never drags out a new event. */
export const TaskPressedInMore: Story = {
	...recorded(
		"month",
		DAY,
		Array.from({ length: 12 }, (_, i) =>
			event(`Away ${i}`, "c1", DAY, "2026-06-11"),
		),
	),
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /more/ }),
		);
		const more = within(await within(document.body).findByRole("dialog"));
		const tick = more.getByRole("checkbox", { name: "Send the numbers" });
		await drag(tick, { x: 0, y: 150 });
		await expect(calls.onPickRange).not.toHaveBeenCalled();
		await userEvent.click(tick);
		await expect(calls.onToggleTask.mock.calls).toEqual([["task"]]);
	},
};

/** The click that ends a drag opens nothing; every other click still does. */
export const DragClickIgnored: Story = {
	...recorded("week", DAY, EVENTS),
	play: async ({ canvasElement }) => {
		const chip = within(canvasElement).getByRole("button", {
			name: /^Budget,/,
		});
		const FINGER = 7;
		await drag(chip, { x: 0, y: 64 });
		await send(chip, "click", centre(chip), FINGER);
		await expect(calls.onSelectEvent).toHaveBeenCalledTimes(1);
		await send(chip, "pointerdown", centre(chip), FINGER);
		await send(chip, "click", centre(chip));
		await expect(calls.onSelectEvent).toHaveBeenCalledTimes(1);
		await send(chip, "click", centre(chip));
		await expect(calls.onSelectEvent).toHaveBeenCalledTimes(2);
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

const MINUTE = 60_000;
const fromNow = (minutes: number) =>
	new Date(Date.now() + minutes * MINUTE).toISOString();
const today = fromNow(0).slice(0, 10);

/** What is on now, what comes next, what clashes, whose it is and what is empty. */
export const AgendaOfToday: Story = {
	...recorded("agenda", today, [
		event("Interview", "c1", fromNow(-30), fromNow(45)),
		event("Walk", "c3", fromNow(120), fromNow(180), { location: "The park" }),
		event("Dinner", "c3", fromNow(150), fromNow(210)),
	]),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const row = (name: RegExp) => canvas.getAllByRole("button", { name })[0];
		await expect(row(/^Interview,/)).toHaveAccessibleDescription(
			/Interview\s*Now\s*Work$/,
		);
		await expect(row(/^Walk,/)).toHaveAccessibleDescription(
			/Walk\s*Next in (2h|1h 59m)\s*Clash\s*Home · The park$/,
		);
		await expect(row(/^Dinner,/)).toHaveAccessibleDescription(
			/Dinner\s*Clash\s*Home$/,
		);
		const bar = canvas.getAllByRole("heading", { level: 3 })[0];
		await expect(bar).toHaveTextContent(/booked/);
		await expect(bar).toHaveTextContent(
			new Date().toLocaleDateString(undefined, {
				day: "numeric",
				month: "short",
				year: "numeric",
				timeZone: "Europe/Amsterdam",
			}),
		);
		await expect(bar.getBoundingClientRect().right).toBe(
			canvasElement.getBoundingClientRect().right,
		);
		await userEvent.click(
			canvas.getByRole("button", { name: /days with nothing booked$/ }),
		);
		await expect(calls.onPickRange.mock.calls).toEqual([
			[expect.objectContaining({ startTime: "10:00", endTime: "11:00" })],
		]);
	},
};

/** Opened on today, the day never starts halfway through an hour's label. */
export const TopHourWhole: Story = {
	...recorded("day", today),
	play: async ({ canvasElement }) => {
		const gutter = canvasElement.querySelector(
			"[data-slot=event-calendar-time-gutter]",
		);
		const viewport = gutter?.closest("[data-slot=scroll-area-viewport]");
		if (!gutter || !viewport) throw new Error("the day has no hours");
		const top = viewport.getBoundingClientRect().top;
		await expect(viewport.scrollTop).toBeGreaterThan(0);
		const cut = within(gutter as HTMLElement)
			.getAllByText(/^\d\d:00$/)
			.map((label) => label.getBoundingClientRect())
			.filter((label) => label.top < top && label.bottom > top);
		await expect(cut).toHaveLength(0);
	},
};
