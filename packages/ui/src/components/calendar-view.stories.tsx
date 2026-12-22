import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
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
