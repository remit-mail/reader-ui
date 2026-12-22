import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventCalendar } from "./reui/event-calendar/event-calendar.js";
import { EventCalendarContent } from "./reui/event-calendar/event-calendar-content.js";
import { EventCalendarNav } from "./reui/event-calendar/event-calendar-nav.js";
import type {
	CalendarEvent,
	CalendarView,
} from "./reui/event-calendar/event-calendar-types.js";
import { Calendar } from "./ui/calendar.js";

const meta: Meta = {
	title: "Design System/Calendar/Fabric calendar",
	tags: ["proposed"],
};
export default meta;

type Story = StoryObj;

const DAY = new Date(2026, 5, 10);
const at = (day: number, hour: number) => new Date(2026, 5, day, hour);

const EVENTS: CalendarEvent[] = [
	{
		id: "review",
		title: "Design review",
		start: at(9, 10),
		end: at(9, 11),
		color: "var(--fabric-chart-1)",
	},
	{
		id: "planning",
		title: "Planning",
		start: at(10, 9),
		end: at(10, 11),
		color: "var(--fabric-chart-3)",
	},
	{
		id: "release",
		title: "Release",
		start: at(11, 0),
		end: at(12, 0),
		allDay: true,
		color: "var(--fabric-chart-6)",
	},
];

const view = (defaultView: CalendarView): Story => ({
	render: () => (
		<EventCalendar
			defaultEvents={EVENTS}
			defaultDate={DAY}
			defaultView={defaultView}
			onEventUpdate={() => true}
			className="h-dvh w-full"
		>
			<EventCalendarNav />
			<EventCalendarContent />
		</EventCalendar>
	),
});

export const Week: Story = view("week");
export const WeekPhone: Story = {
	...view("week"),
	globals: { viewport: { value: "mobile" } },
};
export const Month: Story = view("month");
export const Year: Story = view("year");
export const Agenda: Story = view("agenda");

export const MonthPicker: Story = {
	render: () => (
		<Calendar mode="single" defaultMonth={DAY} selected={DAY} className="m-4" />
	),
};
