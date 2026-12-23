import { useId } from "react";
import { drawerChipClass } from "./drawer-row.js";
import type { FilterSheetProps } from "./filter-sheet.js";
import { Checkbox } from "./ui/checkbox.js";
import { Label } from "./ui/label.js";

export type FilterDrawerProps = Pick<
	FilterSheetProps,
	| "categories"
	| "filters"
	| "selectedCategory"
	| "activeFilters"
	| "onSelectCategory"
	| "onToggleFilter"
>;

/**
 * What the phone's drawer offers to narrow a list. Each choice works at once, on
 * the list behind the drawer, so there is nothing to confirm. Clear belongs in
 * the drawer's title row.
 */
export function FilterDrawer({
	categories,
	filters,
	selectedCategory,
	activeFilters,
	onSelectCategory,
	onToggleFilter,
}: FilterDrawerProps) {
	const kinds = useId();
	return (
		<>
			{filters.map(({ id, label }) => (
				<Label
					key={id}
					className="min-h-12 gap-3 rounded-md px-3 text-[15px] font-normal active:bg-muted"
				>
					<Checkbox
						checked={activeFilters.has(id)}
						onCheckedChange={() => onToggleFilter(id)}
					/>
					{label}
				</Label>
			))}
			<fieldset aria-labelledby={kinds} className="px-3 pt-2 pb-3">
				<div id={kinds} className="pb-2 text-sm text-muted-foreground">
					Kind of email
				</div>
				<div className="flex flex-wrap gap-2">
					{categories.map(({ id, label }) => (
						<button
							key={id}
							type="button"
							aria-pressed={id === selectedCategory}
							onClick={() => onSelectCategory(id)}
							className={drawerChipClass(id === selectedCategory)}
						>
							{label}
						</button>
					))}
				</div>
			</fieldset>
		</>
	);
}
