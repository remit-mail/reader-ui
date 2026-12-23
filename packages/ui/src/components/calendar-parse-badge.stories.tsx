import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarParseBadge } from "./calendar-parse-badge.js";
import type { CalendarParseMethod } from "./calendar-types.js";

/**
 * Which rung of the ladder answered. The difference between a field the sender
 * stated and a reading of their prose decides how hard the reader has to check,
 * so the badge says which one it was.
 */
const meta: Meta<typeof CalendarParseBadge> = {
	title: "Design System/Calendar/Parse badge",
	component: CalendarParseBadge,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof CalendarParseBadge>;

const methods: CalendarParseMethod[] = ["ics", "markup", "pattern"];

/** The whole ladder at once. */
export const EveryRung: Story = {
	render: () => (
		<div className="flex flex-col items-start gap-3">
			{methods.map((method) => (
				<CalendarParseBadge key={method} method={method} />
			))}
		</div>
	),
};

/** An attached invitation: the sender's own fields, copied. */
export const AttachedInvitation: Story = {
	args: { method: "ics" },
};

/** A reading of the prose, which is the rung that can be wrong. */
export const ReadFromTheWords: Story = {
	args: { method: "pattern" },
};
