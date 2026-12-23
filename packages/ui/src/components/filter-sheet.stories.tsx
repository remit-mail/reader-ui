import type { Meta, StoryObj } from "@storybook/react";
import { type ReactNode, useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import {
	FilterPanelProvider,
	FilterSheet,
	type FilterSheetCategory,
	type FilterSheetFilter,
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
}: {
	initialCategory?: string;
	initialFilters?: Set<string>;
	initialExpanded?: boolean;
	hideChrome?: boolean;
}) {
	const [category, setCategory] = useState(initialCategory);
	const [activeFilters, setActiveFilters] =
		useState<Set<string>>(initialFilters);
	const [expanded, setExpanded] = useState(initialExpanded);

	return (
		<div className="h-[600px] w-[390px] max-w-full">
			<FilterSheet
				hideChrome={hideChrome}
				categories={CATEGORIES}
				filters={FILTERS}
				selectedCategory={category}
				activeFilters={activeFilters}
				expanded={expanded}
				onSelectCategory={setCategory}
				onToggleFilter={(id) =>
					setActiveFilters((prev) => {
						const next = new Set(prev);
						if (next.has(id)) next.delete(id);
						else next.add(id);
						return next;
					})
				}
				onClear={() => {
					setCategory("all");
					setActiveFilters(new Set());
				}}
				onExpandedChange={setExpanded}
			>
				<SampleList />
			</FilterSheet>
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
 * The same shell with the filter row dropped, which is what a live search does:
 * a query narrows the same list by the same intent, so the two never share the
 * row. The children stay exactly where they were — swapping their parent for a
 * plain container instead would remount everything under it, including a search
 * field being typed into.
 */
export const ChromeHidden: Story = {
	render: () => <ControlledShell hideChrome />,
};

function UnderAHeader({ children }: { children: ReactNode }) {
	return (
		<FilterPanelProvider hasSheet>
			<header className="flex h-10 items-center gap-1 px-3">
				<h1 className="min-w-0 flex-1 truncate px-1 text-sm font-label">
					Inbox
				</h1>
				<FilterToggle />
			</header>
			{children}
		</FilterPanelProvider>
	);
}

const phone = { viewport: { value: "mobile" } };

/** On a phone the list's header holds the button, and the filter is a drawer. */
export const Phone: Story = {
	globals: phone,
	render: () => (
		<UnderAHeader>
			<ControlledShell />
		</UnderAHeader>
	),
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
		<UnderAHeader>
			<ControlledShell
				initialCategory="transactional"
				initialFilters={new Set(["unread", "attachment", "flagged"])}
			/>
		</UnderAHeader>
	),
};
