import {
	type CalendarDescriptor,
	type EventDraft,
	EventEditor,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const meta: Meta<typeof EventEditor> = {
	title: "Calendar/Event routes",
	component: EventEditor,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof EventEditor>;

const calendars: CalendarDescriptor[] = [
	{
		id: "c1",
		accountId: "a1",
		accountLabel: "Work",
		name: "Northwind",
		color: "cal-1",
	},
	{
		id: "c3",
		accountId: "a2",
		accountLabel: "Personal",
		name: "Personal",
		color: "cal-2",
	},
	{
		id: "c4",
		accountId: "a2",
		accountLabel: "Personal",
		name: "Family",
		color: "cal-3",
	},
];

const overnight: EventDraft = {
	title: "Release window",
	date: "2026-06-12",
	startTime: "23:00",
	endDate: "2026-06-13",
	endTime: "01:00",
	allDay: false,
	calendarId: "c1",
	location: "",
	guests: [],
	notes: "",
	repeat: "",
};

export const AllDayRoundTrip: Story = {
	tags: ["!dev"],
	render: () => {
		const [draft, setDraft] = useState(overnight);
		const [expanded, setExpanded] = useState(false);
		return (
			<div className="max-w-sm rounded-lg border border-line bg-surface-raised p-4">
				<EventEditor
					draft={draft}
					onChange={setDraft}
					calendars={calendars}
					expanded={expanded}
					onToggleExpanded={() => setExpanded((open) => !open)}
					onSave={() => {}}
					onCancel={() => {}}
				/>
			</div>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const allDay = canvas.getByLabelText("All day");

		await userEvent.click(allDay);
		await expect(canvas.getByLabelText("End date")).toHaveValue("2026-06-12");

		await userEvent.click(allDay);
		await expect(canvas.getByLabelText("End date")).toHaveValue("2026-06-13");
		await expect(canvas.getByLabelText("End time")).toHaveValue("01:00");
		await expect(
			canvas.queryByText(/Ends before it starts/),
		).not.toBeInTheDocument();
	},
};
