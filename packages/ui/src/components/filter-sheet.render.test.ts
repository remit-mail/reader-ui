import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import {
	FilterPanelProvider,
	FilterSheet,
	type FilterSheetProps,
	FilterToggle,
} from "./filter-sheet.js";

const categories = [
	{ id: "all", label: "All", tone: "neutral" as const },
	{ id: "personal", label: "Personal", tone: "positive" as const },
];

const filters = [
	{ id: "unread", label: "Unread" },
	{ id: "attachment", label: "Has attachment" },
];

function render(overrides: Partial<FilterSheetProps> = {}): string {
	return renderToString(
		createElement(FilterSheet, {
			categories,
			filters,
			selectedCategory: "all",
			activeFilters: new Set<string>(),
			onSelectCategory: () => undefined,
			onToggleFilter: () => undefined,
			onClear: () => undefined,
			onExpandedChange: () => undefined,
			...overrides,
		}),
	);
}

describe("FilterSheet", () => {
	it("collapsed shows the Filters bar and an expand caret", () => {
		const html = render({ expanded: false });
		assert.match(html, /Filters/);
		assert.match(html, /aria-label="Expand filters"/);
		assert.match(html, /aria-expanded="false"/);
	});

	it("collapsed does not render the filter rows", () => {
		const html = render({ expanded: false });
		assert.doesNotMatch(html, /Has attachment/);
	});

	it("expanded renders category and filter rows", () => {
		const html = render({ expanded: true });
		assert.match(html, /aria-label="Collapse filters"/);
		assert.match(html, /Personal/);
		assert.match(html, /Has attachment/);
	});

	it("renders a clear control when a filter is active", () => {
		const html = render({
			expanded: true,
			activeFilters: new Set(["unread"]),
		});
		assert.match(html, /aria-label="Clear filters"/);
	});
});

describe("FilterSheet under a FilterPanelProvider", () => {
	const underProvider = (overrides: Partial<FilterSheetProps> = {}) =>
		renderToString(
			createElement(
				FilterPanelProvider,
				{ hasSheet: true },
				createElement(FilterToggle),
				createElement(FilterSheet, {
					categories,
					filters,
					selectedCategory: "all",
					activeFilters: new Set<string>(),
					onSelectCategory: () => undefined,
					onToggleFilter: () => undefined,
					onClear: () => undefined,
					...overrides,
				}),
			),
		);

	it("spends no row of its own on a trigger — the header carries the caret", () => {
		const html = underProvider();
		assert.equal(
			html.match(/aria-label="Expand filters"/g)?.length,
			1,
			"exactly one filter control on the page",
		);
		assert.doesNotMatch(html, /h-section-row/, "no trigger row");
	});

	it("starts collapsed even where a nearer component asks to be expanded", () => {
		const html = underProvider({ expanded: true });
		assert.doesNotMatch(html, /Has attachment/, "panel is closed");
	});

	it("renders nothing for a toggle with no panel above it", () => {
		assert.equal(renderToString(createElement(FilterToggle)), "");
	});

	it("renders nothing while the provider reports no sheet", () => {
		const html = renderToString(
			createElement(
				FilterPanelProvider,
				{ hasSheet: false },
				createElement(FilterToggle),
			),
		);
		assert.equal(html, "");
	});
});
