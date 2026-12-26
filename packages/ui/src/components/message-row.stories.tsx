import type { Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import {
	ComfortableRowBody,
	CompactRowBody,
	comfortableRowClass,
	compactRowClass,
} from "./message-row.js";

const meta: Meta = {
	title: "Design System/Mail/Message row",
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj;

const clock = (hour12: boolean) =>
	new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "numeric",
		hour12,
	}).format(new Date(2026, 8, 25, 22, 45));

const TIMES = [clock(true), clock(false), "Wednesday", "Sep 25, 2025"];

const DENSITIES = [
	["Compact", compactRowClass, CompactRowBody],
	["Comfortable", comfortableRowClass, ComfortableRowBody],
] as const;

/** The time keeps to one line, inside the row, in the narrowest list: 280px, less its padding. */
export const TimeInANarrowList: Story = {
	render: () => (
		<div className="w-66 space-y-4">
			{DENSITIES.map(([density, rowClass, RowBody]) => (
				<section key={density} aria-label={density}>
					{TIMES.map((timeLabel) => (
						<div key={timeLabel} data-row className={rowClass({})}>
							<RowBody
								thread={{
									id: timeLabel,
									accountId: "a1",
									fromName: "Alexandra Riverstone",
									fromEmail: "alex@example.com",
									subject: "Q3 planning notes",
									snippet: "Pushed the deck to the shared drive.",
									timeLabel,
									hasAttachment: true,
								}}
							/>
						</div>
					))}
				</section>
			))}
		</div>
	),
	play: async ({ canvasElement }) => {
		for (const [density] of DENSITIES) {
			const rows = within(canvasElement).getByRole("region", { name: density });
			for (const label of TIMES) {
				const time = within(rows).getByText(label);
				const lines = document.createRange();
				lines.selectNodeContents(time);
				await expect(lines.getClientRects()).toHaveLength(1);
				const row = time.closest("[data-row]");
				await expect(lines.getBoundingClientRect().right).toBeLessThanOrEqual(
					row?.getBoundingClientRect().right ?? 0,
				);
			}
		}
	},
};
