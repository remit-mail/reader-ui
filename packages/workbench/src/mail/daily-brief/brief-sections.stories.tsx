import {
	type BriefCategoryFilter,
	type BriefFilterControl,
	type BriefFilterId,
	BriefSections,
	type BriefSectionsProps,
	ComfortableRow,
	narrowBriefSections,
	type ThreadRowData,
	type ThreadSection,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function newsletterRow(i: number): ThreadRowData {
	return {
		id: `n${i}`,
		accountId: "a1",
		fromName: `Digest ${i}`,
		fromEmail: `digest${i}@news.example`,
		subject: `This week, edition ${i}`,
		snippet: "Stories you might have missed.",
		timeLabel: "Thu",
		isRead: true,
		category: "newsletter",
	};
}

const countedNewsletter: ThreadSection = {
	id: "newsletter",
	label: "Newsletter",
	threads: Array.from({ length: 10 }, (_, i) => newsletterRow(i + 1)),
	total: { kind: "exact", value: 2295 },
};

/**
 * The live shape: each section is its own category-scoped query, so its header
 * carries that category's real size and its rows are the newest page of it.
 */
const countedSections: ThreadSection[] = [
	{
		id: "personal",
		label: "Personal",
		threads: [
			{
				id: "p1",
				accountId: "a1",
				fromName: "Priya Nair",
				fromEmail: "priya@example.com",
				subject: "Design review tomorrow",
				snippet: "Can we move it to 2pm? I have a conflict.",
				timeLabel: "8:15",
				isRead: false,
				category: "personal",
			},
		],
		total: { kind: "exact", value: 4753 },
	},
	countedNewsletter,
	{
		id: "social",
		label: "Social",
		threads: [],
		total: { kind: "exact", value: 88 },
		loading: true,
	},
	{
		id: "marketing",
		label: "Marketing",
		threads: [],
		error: true,
	},
	{
		id: "uncategorized",
		label: "Unclassified",
		threads: [],
		total: { kind: "exact", value: 12 },
	},
];

type BriefHostProps = Omit<
	BriefSectionsProps,
	keyof BriefFilterControl | "onSelectBriefCategory"
>;

/**
 * The host these stories need, because `BriefSections` has stopped being one.
 * The list draws the chips and the category pills and applies neither; the
 * answer comes from whoever holds the rows — the server in the app, this
 * component over its fixtures here (#314). Without it a chip would tick and the
 * list would not move.
 */
function BriefHost({
	sections,
	briefCategory: scope = "all",
	...rest
}: BriefHostProps) {
	const [filters, setFilters] = useState<ReadonlySet<BriefFilterId>>(new Set());
	const [category, setCategory] = useState<BriefCategoryFilter>(scope);
	return (
		<BriefSections
			{...rest}
			sections={narrowBriefSections(sections, category, filters)}
			briefCategory={category}
			onSelectBriefCategory={setCategory}
			activeFilters={filters}
			onToggleFilter={(id) =>
				setFilters((prev) => {
					const next = new Set(prev);
					if (next.has(id)) next.delete(id);
					else next.add(id);
					return next;
				})
			}
			onClearFilters={() => {
				setCategory("all");
				setFilters(new Set());
			}}
		/>
	);
}

const meta: Meta<typeof BriefHost> = {
	title: "Mail/Daily brief",
	component: BriefHost,
	parameters: { layout: "fullscreen" },
	args: {
		Row: ComfortableRow,
		briefCategory: "all",
		onSelectThread: () => undefined,
	},
};
export default meta;

type Story = StoryObj<typeof BriefHost>;

/**
 * (b2) The live brief: each header carries its category's real size, a section
 * whose rows have not arrived shows the loading treatment under its total, a
 * section whose own request failed says so and offers its own retry, and a
 * section a chip emptied says so too. "Show all" hands the reader to that
 * category's own list rather than fetching more rows here.
 */
export const ServerTotals: Story = {
	args: {
		sections: countedSections,
		briefCategory: "all",
		onShowAllSection: () => undefined,
		onRetrySection: () => undefined,
	},
	render: (args) => (
		<div className="flex h-screen w-96 flex-col border-r border-line">
			<BriefHost {...args} />
		</div>
	),
};
