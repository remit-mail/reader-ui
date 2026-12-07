import { AttendeeList, type CalendarAttendee } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

/**
 * Who is coming, and whether they said so. The reply is words and a mark, never
 * a colour on its own.
 */
const meta: Meta = {
	title: "Calendar/Event routes",
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj;

const attendees: CalendarAttendee[] = [
	{
		name: "Priya Natarajan",
		email: "priya@northwind.example",
		rsvp: "accepted",
		role: "organizer",
	},
	{
		name: "Marcus Webb",
		email: "marcus@northwind.example",
		rsvp: "accepted",
		role: "attendee",
	},
	{
		name: "Dana Okafor",
		email: "dana@northwind.example",
		rsvp: "tentative",
		role: "attendee",
	},
	{
		name: "Aisha Khan",
		email: "aisha@northwind.example",
		rsvp: "noReply",
		role: "attendee",
	},
	{
		name: "Sven Larsen",
		email: "sven@northwind.example",
		rsvp: "declined",
		role: "attendee",
	},
];

/**
 * The same list where the surface has something to say about the person behind
 * a row. A row is then a disclosure: it opens under the guest, the same
 * activation closes it, and what opens is the caller's — the kit places it and
 * knows nothing else about it.
 */
export const WithContext: Story = {
	tags: ["!dev"],
	render: () => {
		const [active, setActive] = useState("");
		return (
			<div className="max-w-sm rounded-lg border border-line bg-surface p-3">
				<AttendeeList
					attendees={attendees}
					activeEmail={active}
					onActivate={setActive}
					renderContext={(attendee) => (
						<p className="w-64 rounded-lg border border-line bg-surface-raised p-3 text-xs text-fg-muted">
							{`Everything ${attendee.name} has written lately would go here.`}
						</p>
					)}
				/>
			</div>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const guest = canvas.getByRole("button", { name: /Aisha Khan/ });

		await userEvent.click(guest);

		const opened = await waitFor(() =>
			canvas.getByText(/Everything Aisha Khan has written/),
		);
		await expect(guest).toHaveAttribute("aria-expanded", "true");
		await expect(guest).toHaveAttribute(
			"aria-controls",
			opened.parentElement?.id,
		);

		await userEvent.click(opened);

		await waitFor(() => expect(opened).toBeInTheDocument());
		await expect(guest).toHaveAttribute("aria-expanded", "true");
	},
};
