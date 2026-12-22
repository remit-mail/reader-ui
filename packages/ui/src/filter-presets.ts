import { categoryChips } from "./category-presentation.js";
import type {
	FilterSheetCategory,
	FilterSheetFilter,
} from "./components/filter-sheet.js";

/**
 * A FilterSheet configuration: the category and attribute groups for one view. Feed straight into `<FilterSheet {...preset} />`.
 */
export interface FilterPreset {
	categories: FilterSheetCategory[];
	filters: FilterSheetFilter[];
}

const UNREAD: FilterSheetFilter = { id: "unread", label: "Unread" };
// `flagged` is the wire name (IMAP \Flagged); the user-facing label is "Starred".
const FLAGGED: FilterSheetFilter = { id: "flagged", label: "Starred" };
const HAS_ATTACHMENT: FilterSheetFilter = {
	id: "attachment",
	label: "Has attachment",
};

/**
 * Inbox filter: categories + Unread/Flagged/Has attachment.
 */
export function inboxFilterConfig(): FilterPreset {
	return {
		categories: [...categoryChips],
		filters: [UNREAD, FLAGGED, HAS_ATTACHMENT],
	};
}

/**
 * Flagged virtual-mailbox filter: categories + Unread/Has attachment. The view
 * is already scoped to starred mail, so it never offers the redundant Flagged
 * filter.
 */
export function flaggedFilterConfig(): FilterPreset {
	return {
		categories: [...categoryChips],
		filters: [UNREAD, HAS_ATTACHMENT],
	};
}
