import type { Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import { categoryTone, type ThreadCategory } from "../category-presentation.js";
import { inboxFilterConfig } from "../filter-presets.js";
import { Badge } from "./badge.js";
import {
	type CategoryTone,
	FilterSheet,
	type FilterSheetCategory,
} from "./filter-sheet.js";

interface CategoryPresentation {
	category: ThreadCategory;
	/** The one word every surface calls this category: chip and badge. */
	label: string;
	tone: CategoryTone;
}

/**
 * The canonical presentation of every message category, in chip-row order.
 *
 * The labels are the ones the filter chips and the search tokens already share, so a category reads the same word wherever it is
 * named — including on the row badge, which drops the separate "receipt" and
 * "notification" wording: a reader who picks the Transactional chip has to be
 * able to see that it was that chip which produced the badge.
 *
 * The tones are the row badge's, the surface the reader meets thousands of
 * times: Personal accents, Transactional reads positive, Social warns, and
 * everything else is neutral. Marketing is not a hazard and does not warn.
 *
 * The chip row leads with All and puts Unclassified straight after Personal —
 * pending classification is a named state, offered where the reader looks for
 * their own mail.
 */
const CANONICAL: readonly CategoryPresentation[] = [
	{
		category: "personal",
		label: "Personal",
		tone: "accent",
	},
	{
		category: "uncategorized",
		label: "Unclassified",
		tone: "neutral",
	},
	{
		category: "transactional",
		label: "Transactional",
		tone: "positive",
	},
	{
		category: "newsletter",
		label: "Newsletter",
		tone: "neutral",
	},
	{
		category: "marketing",
		label: "Marketing",
		tone: "neutral",
	},
	{
		category: "social",
		label: "Social",
		tone: "warning",
	},
	{
		category: "automated",
		label: "Automated",
		tone: "neutral",
	},
	{
		category: "coldOutreach",
		label: "Cold outreach",
		tone: "neutral",
	},
];

const chipCategories: FilterSheetCategory[] = [
	{ id: "all", label: "All", tone: "neutral" },
	...CANONICAL.map(({ category, label, tone }) => ({
		id: category,
		label,
		tone,
	})),
];

const meta: Meta = {
	title: "Design System/Mail/Category presentation",
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj;

/**
 * The decision itself, in one place: per category, the label every surface
 * shows, the tone it carries and where it sits in the chip row.
 */
export const CanonicalTable: Story = {
	render: () => (
		<table className="w-full text-left text-xs text-muted-foreground">
			<thead>
				<tr className="text-2xs uppercase tracking-wider text-faint">
					<th className="py-1 pr-4 font-semibold">Category</th>
					<th className="py-1 pr-4 font-semibold">Label</th>
					<th className="py-1 pr-4 font-semibold">Tone</th>
					<th className="py-1 pr-4 font-semibold">Chip</th>
				</tr>
			</thead>
			<tbody className="divide-y divide-border">
				{CANONICAL.map((entry, index) => (
					<tr
						key={entry.category}
						data-category={entry.category}
						data-tone={entry.tone}
					>
						<td className="py-1.5 pr-4 font-mono text-faint">
							{entry.category}
						</td>
						<td className="py-1.5 pr-4">
							<Badge tone={entry.tone}>{entry.label}</Badge>
						</td>
						<td className="py-1.5 pr-4">{entry.tone}</td>
						<td className="py-1.5 pr-4 tabular-nums">{index + 2}</td>
					</tr>
				))}
			</tbody>
		</table>
	),
	play: async ({ canvasElement }) => {
		const rows = Array.from(
			canvasElement.querySelectorAll<HTMLTableRowElement>("tbody tr"),
		);
		await expect(rows).toHaveLength(CANONICAL.length);
		for (const [index, entry] of CANONICAL.entries()) {
			const row = rows[index];
			await expect(row).toHaveAttribute("data-category", entry.category);
			await expect(row).toHaveAttribute("data-tone", entry.tone);
			await expect(within(row).getByText(entry.label)).toBeVisible();
			await expect(within(row).getByText(entry.tone)).toBeVisible();
			await expect(categoryTone[entry.category]).toBe(entry.tone);
		}
		const labels = CANONICAL.map((entry) => entry.label);
		await expect(new Set(labels).size).toBe(labels.length);
	},
};

/**
 * The chip row: All, then the categories in the order the reader meets them.
 * Every chip carries its category's tone, so the chip and the badge the chip
 * filters for read alike.
 */
export const ChipRow: Story = {
	render: () => (
		<div className="h-96 w-96 border border-border">
			<FilterSheet
				categories={chipCategories}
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
		const canvas = within(canvasElement);
		const chips = within(canvas.getByRole("group", { name: "Categories" }));
		await expect(
			chips.getAllByRole("button").map((chip) => chip.textContent),
		).toEqual(["All", ...CANONICAL.map((entry) => entry.label)]);
		await expect(
			inboxFilterConfig().categories.map((category) => category.id),
		).toEqual(["all", ...CANONICAL.map((entry) => entry.category)]);
	},
};
