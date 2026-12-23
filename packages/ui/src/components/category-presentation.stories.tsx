import type { Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import {
	CATEGORY_PRESENTATION,
	categoryChips,
} from "../category-presentation.js";
import { inboxFilterConfig } from "../filter-presets.js";
import { FilterSheet } from "./filter-sheet.js";
import { ComfortableRowBody, comfortableRowClass } from "./message-row.js";

const meta: Meta = {
	title: "Design System/Mail/Category presentation",
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj;

const NEUTRAL = "bg-secondary";

/** The agreed word and badge colour of every category, in chip-row order. */
const AGREED = [
	["Personal", "bg-link/10"],
	["Unclassified", NEUTRAL],
	["Transactional", "bg-success/10"],
	["Newsletter", NEUTRAL],
	["Marketing", NEUTRAL],
	["Social", "bg-warning/10"],
	["Automated", NEUTRAL],
	["Cold outreach", NEUTRAL],
] as const;

/**
 * The chip row: All, then the categories in the order the reader meets them.
 * A chip and the badge it filters for read alike.
 */
export const ChipRow: Story = {
	render: () => (
		<div className="h-96 w-96 border border-border">
			<FilterSheet
				categories={[...categoryChips]}
				filters={inboxFilterConfig().filters}
				selectedCategory="all"
				activeFilters={new Set<string>()}
				expanded
				onSelectCategory={() => undefined}
				onToggleFilter={() => undefined}
				onExpandedChange={() => undefined}
				onClear={() => undefined}
			/>
		</div>
	),
	play: async ({ canvasElement }) => {
		const chips = within(
			within(canvasElement).getByRole("group", { name: "Categories" }),
		);
		await expect(
			chips.getAllByRole("button").map((chip) => chip.textContent),
		).toEqual(["All", ...AGREED.map(([label]) => label)]);
		for (const [label, colour] of AGREED) {
			await expect(chips.getByText(label)).toHaveClass(colour);
		}
	},
};

/** The badge on a message row. Personal mail is the default and carries none. */
export const RowBadge: Story = {
	render: () => (
		<div className="max-w-md border border-border">
			{CATEGORY_PRESENTATION.map(({ category }) => (
				<div key={category} className={comfortableRowClass({})}>
					<ComfortableRowBody
						thread={{
							id: category,
							fromName: "Alice Example",
							subject: "Subject",
							snippet: "Snippet",
							timeLabel: "09:00",
							isRead: true,
							category,
						}}
					/>
				</div>
			))}
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByText("Personal")).toBeNull();
		for (const [label, colour] of AGREED.slice(1)) {
			await expect(canvas.getByText(label)).toHaveClass(colour);
		}
	},
};
