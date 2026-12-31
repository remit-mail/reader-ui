import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import {
	FilterPanelProvider,
	FilterSheet,
	type FilterSheetCategory,
	type FilterSheetFilter,
	FilterSummary,
	FilterToggle,
} from "./filter-sheet.js";

const CATEGORIES: FilterSheetCategory[] = [
	{ id: "all", label: "All", variant: "secondary" },
	{ id: "personal", label: "Personal", variant: "success-light" },
	{ id: "uncategorized", label: "Unclassified", variant: "secondary" },
	{ id: "newsletters", label: "Newsletters", variant: "info-light" },
	{ id: "marketing", label: "Marketing", variant: "warning-light" },
	{ id: "automated", label: "Automated", variant: "secondary" },
	{ id: "transactional", label: "Transactional", variant: "destructive-light" },
];

const FILTERS: FilterSheetFilter[] = [
	{ id: "unread", label: "Unread" },
	{ id: "attachment", label: "Has attachment" },
	{ id: "flagged", label: "Starred" },
];

const meta: Meta<typeof FilterSheet> = {
	title: "Design System/Filters/FilterSheet",
	component: FilterSheet,
	parameters: {
		layout: "fullscreen",
	},
};
export default meta;

type Story = StoryObj<typeof FilterSheet>;

function SampleList() {
	return (
		<ul className="divide-y divide-border">
			{Array.from({ length: 12 }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
				<li key={i} className="px-3 py-3 text-dense text-muted-foreground">
					Message {i + 1}
				</li>
			))}
		</ul>
	);
}

function ControlledShell({
	initialCategory = "all",
	initialFilters = new Set<string>(),
	initialExpanded = true,
	hideChrome = false,
	underAHeader = false,
	searching = false,
}: {
	initialCategory?: string;
	initialFilters?: Set<string>;
	initialExpanded?: boolean;
	hideChrome?: boolean;
	/** The list has a header, which holds the filter's button. */
	underAHeader?: boolean;
	searching?: boolean;
}) {
	const [category, setCategory] = useState(initialCategory);
	const [activeFilters, setActiveFilters] =
		useState<Set<string>>(initialFilters);
	const [expanded, setExpanded] = useState(initialExpanded);

	const filter = {
		categories: CATEGORIES,
		filters: FILTERS,
		selectedCategory: category,
		activeFilters,
		onSelectCategory: setCategory,
		onToggleFilter: (id: string) =>
			setActiveFilters((prev) => {
				const next = new Set(prev);
				if (next.has(id)) next.delete(id);
				else next.add(id);
				return next;
			}),
		onClear: () => {
			setCategory("all");
			setActiveFilters(new Set());
		},
	};
	const sheet = (
		<FilterSheet
			{...filter}
			hideChrome={hideChrome || searching}
			expanded={expanded}
			onExpandedChange={setExpanded}
		>
			<SampleList />
		</FilterSheet>
	);

	return (
		<div className="h-[600px] w-[390px] max-w-full">
			{underAHeader ? (
				<FilterPanelProvider filter={filter} searching={searching}>
					<header>
						<div className="flex h-12 items-center gap-1 px-3 md:h-10">
							<h1 className="min-w-0 flex-1 truncate px-1 text-sm font-label">
								Inbox
							</h1>
							<FilterToggle />
						</div>
						<FilterSummary />
					</header>
					{sheet}
				</FilterPanelProvider>
			) : (
				sheet
			)}
		</div>
	);
}

export const Expanded: Story = {
	render: () => <ControlledShell initialExpanded={true} />,
};

export const CollapsedWithActiveFilters: Story = {
	render: () => (
		<ControlledShell
			initialExpanded={false}
			initialCategory="personal"
			initialFilters={new Set(["unread", "attachment"])}
		/>
	),
};

/**
 * Unclassified selected. Mail the classifier has not reached is a filterable
 * value of its own and never folds into Personal (issue #45), so the chip and
 * its collapsed summary carry their own label and tone.
 */
export const CollapsedWithUnclassified: Story = {
	render: () => (
		<ControlledShell initialExpanded={false} initialCategory="uncategorized" />
	),
};

export const CollapsedEmpty: Story = {
	render: () => <ControlledShell initialExpanded={false} />,
};

/**
 * The same shell with the filter row dropped, which is what a live search does
 * while no filter is on. The children stay exactly where they were — swapping their parent for a
 * plain container instead would remount everything under it, including a search
 * field being typed into.
 */
export const ChromeHidden: Story = {
	render: () => <ControlledShell hideChrome />,
};

/** A search takes the caret away, so the header names the filter limiting it. */
export const SearchingWithAFilterOn: Story = {
	render: () => (
		<ControlledShell
			underAHeader
			searching
			initialCategory="personal"
			initialFilters={new Set(["unread", "attachment"])}
		/>
	),
};

const phone = { viewport: { value: "mobile" } };

/** On a phone the list's header holds the button, and the filter is a drawer. */
export const Phone: Story = {
	globals: phone,
	render: () => <ControlledShell underAHeader />,
	play: async () => {
		const opener = screen.getByRole("button", { name: "Filter" });
		await userEvent.click(opener);
		const drawer = await screen.findByRole("dialog", { name: "Filter" });
		await waitFor(() => expect(drawer).toHaveFocus());
		await userEvent.click(screen.getByRole("button", { name: "Personal" }));
		await userEvent.click(screen.getByRole("button", { name: "Unread" }));
		await expect(drawer).toBeVisible();
	},
};

/** Closed, a row under the header says which filter is on, and clears it. */
export const PhoneFilterOn: Story = {
	globals: phone,
	render: () => (
		<ControlledShell
			underAHeader
			initialCategory="transactional"
			initialFilters={new Set(["unread", "attachment", "flagged"])}
		/>
	),
};

/** The row goes with the filter, so the focus goes to the filter's button. */
export const PhoneFilterCleared: Story = {
	...PhoneFilterOn,
	tags: ["!dev"],
	play: async () => {
		await userEvent.click(
			screen.getByRole("button", { name: "Clear filters" }),
		);
		await expect(screen.queryByText("Transactional")).toBeNull();
		await expect(screen.getByRole("button", { name: "Filter" })).toHaveFocus();
	},
};

/** A finger clears the filter that limits a search. */
export const TabletSearchingWithAFilterOn: Story = {
	...SearchingWithAFilterOn,
	tags: ["!dev"],
	globals: { viewport: { value: "tablet" } },
	play: async () => {
		const clear = screen.getByRole("button", { name: "Clear filters" });
		await expect(clear.offsetHeight).toBeGreaterThanOrEqual(44);
	},
};
