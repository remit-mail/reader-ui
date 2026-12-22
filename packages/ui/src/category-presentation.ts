import type {
	CategoryVariant,
	FilterSheetCategory,
} from "./components/filter-sheet.js";

/**
 * The classifier's message categories.
 *
 * Mirrors the generated `MessageCategory` enum (@remit/domain-enums) by value.
 * The kit cannot import that package — it is a local build artifact
 * (`file:build/ts-enums`) and @remit/ui publishes standalone — so this is the
 * kit's one owner of the union, and every other surface narrows to it.
 */
export type ThreadCategory =
	| "uncategorized"
	| "personal"
	| "newsletter"
	| "marketing"
	| "automated"
	| "transactional"
	| "social"
	| "coldOutreach";

/** How one category reads: on a chip and on a row badge. */
export interface CategoryPresentation {
	category: ThreadCategory;
	/** The one word every surface calls this category: chip and badge. */
	label: string;
	variant: CategoryVariant;
}

/**
 * The canonical presentation of every message category, in chip-row order.
 * Pinned by `category-presentation.stories.tsx`.
 *
 * A category reads the same word wherever it is named — including on the row
 * badge, which drops the separate "receipt" and "notification" wording: a reader
 * who picks the Transactional chip has to be able to see that it was that chip
 * which produced the badge.
 *
 * The tones are the row badge's, the surface the reader meets thousands of
 * times: Personal accents, Transactional reads positive, Social warns, and
 * everything else is neutral. Marketing is not a hazard and does not warn.
 *
 * The chip row leads with All and puts Unclassified straight after Personal —
 * pending classification is a named state, offered where the reader looks for
 * their own mail.
 */
export const CATEGORY_PRESENTATION: readonly CategoryPresentation[] = [
	{ category: "personal", label: "Personal", variant: "info-light" },
	{
		category: "uncategorized",
		label: "Unclassified",
		variant: "secondary",
	},
	{
		category: "transactional",
		label: "Transactional",
		variant: "success-light",
	},
	{ category: "newsletter", label: "Newsletter", variant: "secondary" },
	{ category: "marketing", label: "Marketing", variant: "secondary" },
	{ category: "social", label: "Social", variant: "warning-light" },
	{ category: "automated", label: "Automated", variant: "secondary" },
	{
		category: "coldOutreach",
		label: "Cold outreach",
		variant: "secondary",
	},
];

// The table is exhaustive over the union, so the keys are the union — which is
// more than `Object.fromEntries` can say in its return type.
const byCategory = <T>(
	pick: (entry: CategoryPresentation) => T,
): Record<ThreadCategory, T> =>
	Object.fromEntries(
		CATEGORY_PRESENTATION.map((entry) => [entry.category, pick(entry)]),
	) as Record<ThreadCategory, T>;

/** The word every surface shows for a category. */
export const categoryLabels: Record<ThreadCategory, string> = byCategory(
	(entry) => entry.label,
);

/** The tone every surface gives a category. */
export const categoryVariant: Record<ThreadCategory, CategoryVariant> =
	byCategory((entry) => entry.variant);

/**
 * The badge's label for a category, or null where no badge belongs.
 *
 * `personal` is the default and never renders a badge. `uncategorized` does: it
 * used to be displayed as `personal`, which made "the classifier never ran on
 * this message" indistinguishable from "the classifier decided this is a person
 * writing to you" — a classification gap presented as a full personal inbox
 * (issue #45).
 */
export const getCategoryLabel = (
	category: ThreadCategory | undefined,
): string | null => {
	if (!category || category === "personal") return null;
	return categoryLabels[category];
};

/**
 * Whether a string names one of the classifier's categories. A host reading a
 * category off the API narrows it with this rather than asserting it: a value
 * from a newer server that this build has no tone for is a value it cannot
 * render, and it needs to know that rather than find out at lookup time.
 */
export function isThreadCategory(value: string): value is ThreadCategory {
	return Object.hasOwn(categoryVariant, value);
}

/**
 * The category chips for every filter sheet, in chip-row order. The leading
 * "all" clears the category. Per message, not per mailbox, so they apply in every
 * list alike.
 */
export const categoryChips: readonly FilterSheetCategory[] = [
	{ id: "all", label: "All", variant: "secondary" },
	...CATEGORY_PRESENTATION.map((entry) => ({
		id: entry.category,
		label: entry.label,
		variant: entry.variant,
	})),
];
