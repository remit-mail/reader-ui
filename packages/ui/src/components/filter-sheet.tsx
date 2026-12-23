import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { Funnel } from "../icons.js";
import { cn } from "../lib/cn.js";
import { PHONE_MEDIA_QUERY } from "../lib/layout-breakpoints.js";
import { isSelfRowActivation } from "../lib/row-keyboard.js";
import { useMatchMedia } from "../lib/use-match-media.js";
import { drawerChipClass } from "./drawer-row.js";
import { Badge, type BadgeProps } from "./reui/badge.js";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";

export type CategoryVariant = NonNullable<BadgeProps["variant"]>;

export interface FilterSheetCategory {
	id: string;
	label: string;
	variant?: CategoryVariant;
}

export interface FilterSheetFilter {
	id: string;
	label: string;
}

export interface FilterSheetProps {
	/** Available category options. The first one is treated as "all" (clears category). */
	categories: FilterSheetCategory[];
	/** Available attribute filters for multi-toggle. */
	filters: FilterSheetFilter[];
	/** Currently selected category id. */
	selectedCategory: string;
	/** Currently active filter ids. */
	activeFilters: ReadonlySet<string>;
	/**
	 * Whether the filter panel is expanded.
	 * When omitted the component manages this state internally (collapsed by default).
	 */
	expanded?: boolean;
	/** Called when the user selects a category. */
	onSelectCategory: (id: string) => void;
	/** Called when the user toggles a filter on or off. */
	onToggleFilter: (id: string) => void;
	/** Called when the user clears all selections back to defaults. */
	onClear: () => void;
	/**
	 * Called when the expanded state changes.
	 * Required when `expanded` is a controlled prop.
	 */
	onExpandedChange?: (expanded: boolean) => void;
	/**
	 * Drop the filter row and its panel, keeping the shell and the children
	 * exactly where they are. A search narrows the same list by the same intent
	 * and takes the filter's place, and swapping the children's parent for a
	 * plain container instead would remount everything under it — including a
	 * search field being typed into.
	 */
	hideChrome?: boolean;
	/**
	 * The list rendered below the filter. The expanded panel is inline: it pushes
	 * this content down (the list reflows), it does not overlay it. On a phone it
	 * comes up over the list as a drawer.
	 */
	children?: React.ReactNode;
}

function ChevronDown({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 12 12"
			className={className}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.5}
			aria-hidden="true"
		>
			<path d="M2 4l4 4 4-4" />
		</svg>
	);
}

function Close({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 12 12"
			className={className}
			fill="none"
			stroke="currentColor"
			strokeWidth={1.5}
			aria-hidden="true"
		>
			<path d="M3 3l6 6M9 3l-6 6" />
		</svg>
	);
}

interface FilterPanelState {
	open: boolean;
	setOpen: (open: boolean) => void;
	/** Whether the sheet under this provider is narrowing the list right now. */
	active: boolean;
	setActive: (active: boolean) => void;
	/** Whether a sheet is mounted for the caret to open. */
	hasSheet: boolean;
}

const FilterPanelCtx = createContext<FilterPanelState | null>(null);

/**
 * Shares one filter panel's open state between a list header and the sheet
 * under it, which are siblings in the tree. Wrap both: the header renders a
 * `FilterToggle`, the sheet drops its own trigger row, and the sheet keeps its
 * filter state exactly where it already lives.
 *
 * `hasSheet` states whether a sheet is mounted right now, and the caret stands
 * down for as long as there is no panel behind it. It is required: a view whose
 * body is sometimes something else — a skeleton, an empty state, an error —
 * would otherwise inherit a caret over nothing by saying nothing. Compute it
 * from what the body renders, in the same pass that renders it.
 *
 * `open`/`onOpenChange` hand the panel's state to the host, for a view whose
 * second surface — the phone search takeover — replaces this provider while it
 * is up. Omit both and the provider keeps the state itself.
 */
export function FilterPanelProvider({
	children,
	hasSheet,
	open: openProp,
	onOpenChange,
}: {
	children?: ReactNode;
	hasSheet: boolean;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}) {
	const [internalOpen, setInternalOpen] = useState(false);
	const [active, setActive] = useState(false);
	const open = openProp ?? internalOpen;
	const setOpen = useCallback(
		(next: boolean) => {
			if (openProp === undefined) setInternalOpen(next);
			onOpenChange?.(next);
		},
		[openProp, onOpenChange],
	);
	const value = useMemo(
		() => ({ open, setOpen, active, setActive, hasSheet }),
		[open, setOpen, active, hasSheet],
	);
	return (
		<FilterPanelCtx.Provider value={value}>{children}</FilterPanelCtx.Provider>
	);
}

/**
 * Detaches whatever it wraps from an enclosing `FilterPanelProvider`. A
 * full-screen surface that covers the list — the phone search takeover — carries
 * its own filter chrome, and the caret it would otherwise borrow belongs to a
 * header that is not on screen.
 */
export function FilterPanelBoundary({ children }: { children: ReactNode }) {
	return (
		<FilterPanelCtx.Provider value={null}>{children}</FilterPanelCtx.Provider>
	);
}

/**
 * The filter caret, for a list header to render beside its unread count. It is
 * the view's whole filter affordance; the panel it opens still belongs to the
 * sheet, inline above the rows. On a phone it is a button that opens a drawer.
 *
 * Renders nothing outside a `FilterPanelProvider`, and nothing while that
 * provider reports no sheet — there is no panel to open.
 */
export function FilterToggle() {
	const panel = useContext(FilterPanelCtx);
	const phone = useMatchMedia(PHONE_MEDIA_QUERY);
	if (!panel?.hasSheet) return null;
	const { open, active, setOpen } = panel;
	if (phone)
		return (
			<Button
				variant="ghost"
				size="icon"
				aria-label={active ? "Filter, on" : "Filter"}
				aria-haspopup="dialog"
				onClick={() => setOpen(true)}
				className={cn(
					"size-11 [&_svg]:size-5",
					active && "tint [--c:var(--fabric-accent)]",
				)}
			>
				<Funnel />
			</Button>
		);
	return (
		<button
			type="button"
			onClick={() => setOpen(!open)}
			aria-expanded={open}
			aria-label={open ? "Collapse filters" : "Expand filters"}
			title="Filters"
			className={cn(
				"flex size-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-muted",
				active ? "text-link" : "text-faint hover:text-muted-foreground",
			)}
		>
			<ChevronDown
				className={cn(
					"size-3 transition-transform duration-200",
					open ? "rotate-180" : "rotate-0",
				)}
			/>
		</button>
	);
}

function DrawerChoices({
	legend,
	choices,
	isOn,
	onPick,
}: {
	legend: string;
	choices: FilterSheetFilter[];
	isOn: (id: string) => boolean;
	onPick: (id: string) => void;
}) {
	return (
		<fieldset className="min-w-0">
			<legend className="pb-2 text-sm text-muted-foreground">{legend}</legend>
			<div className="flex flex-wrap gap-2">
				{choices.map(({ id, label }) => (
					<button
						key={id}
						type="button"
						aria-pressed={isOn(id)}
						onClick={() => onPick(id)}
						className={drawerChipClass(isOn(id))}
					>
						{label}
					</button>
				))}
			</div>
		</fieldset>
	);
}

export function FilterSheet({
	categories,
	filters,
	selectedCategory,
	activeFilters,
	expanded: expandedProp,
	onSelectCategory,
	onToggleFilter,
	onClear,
	onExpandedChange,
	hideChrome = false,
	children,
}: FilterSheetProps) {
	const panel = useContext(FilterPanelCtx);
	const phone = useMatchMedia(PHONE_MEDIA_QUERY);
	const isControlled = expandedProp !== undefined;
	const [internalOpen, setInternalOpen] = useState(false);

	// A provider is the composition owner opting the caret into a header above
	// this sheet, so it outranks a nearer component's own expanded state.
	const open = panel?.open ?? (isControlled ? expandedProp : internalOpen);

	const setOpen = useCallback(
		(next: boolean) => {
			if (!isControlled) setInternalOpen(next);
			panel?.setOpen(next);
			onExpandedChange?.(next);
		},
		[isControlled, onExpandedChange, panel],
	);

	const defaultCategory = categories[0];
	const isDefault =
		defaultCategory !== undefined && selectedCategory === defaultCategory.id;

	const hasActive = !isDefault || activeFilters.size > 0;

	const setPanelActive = panel?.setActive;
	useEffect(() => {
		if (!setPanelActive) return;
		setPanelActive(hasActive);
		return () => setPanelActive(false);
	}, [hasActive, setPanelActive]);

	const activeCategory = categories.find((c) => c.id === selectedCategory);

	const summaryChips = hasActive ? (
		<>
			{!isDefault && activeCategory && (
				<Badge variant={activeCategory.variant ?? "secondary"}>
					{activeCategory.label}
				</Badge>
			)}
			{filters
				.filter((f) => activeFilters.has(f.id))
				.map((f) => (
					<span
						key={f.id}
						className="inline-flex items-center rounded-full border border-link tint [--c:var(--fabric-accent)] px-2 py-0.5 text-xs font-medium"
					>
						{f.label}
					</span>
				))}
		</>
	) : (
		<span className="text-xs text-faint">Filters</span>
	);

	const categoryRow = (
		<fieldset
			aria-label="Categories"
			className="min-w-0 flex flex-wrap items-center gap-1.5 px-4 pb-1.5 pt-1.5"
		>
			{categories.map((cat) => {
				const selected = selectedCategory === cat.id;
				return (
					<button
						key={cat.id}
						type="button"
						aria-pressed={selected}
						onClick={() => onSelectCategory(cat.id)}
						className={cn(
							"shrink-0 rounded-full transition-opacity",
							selected
								? "opacity-100 ring-1 ring-link"
								: "opacity-60 hover:opacity-100",
						)}
					>
						<Badge variant={cat.variant ?? "secondary"}>{cat.label}</Badge>
					</button>
				);
			})}
		</fieldset>
	);

	const filterRow = (
		<fieldset
			aria-label="Attributes"
			className="min-w-0 flex flex-wrap items-center gap-1.5 px-4 pb-2 pt-1.5"
		>
			{filters.map((f) => {
				const on = activeFilters.has(f.id);
				return (
					<button
						key={f.id}
						type="button"
						aria-pressed={on}
						onClick={() => onToggleFilter(f.id)}
						className={cn(
							"shrink-0 rounded-full border px-2.5 py-0.5 text-xs transition-colors",
							on
								? "border-link tint [--c:var(--fabric-accent)] font-medium"
								: "border-border text-muted-foreground hover:border-input",
						)}
					>
						{f.label}
					</button>
				);
			})}
			{hasActive && (
				<button
					type="button"
					onClick={onClear}
					className="ml-auto flex items-center gap-1 px-1 text-xs text-faint hover:text-muted-foreground"
				>
					<Close className="size-3" />
					Clear
				</button>
			)}
		</fieldset>
	);

	const activeLabels = [
		...(!isDefault && activeCategory ? [activeCategory] : []),
		...filters.filter((f) => activeFilters.has(f.id)),
	].map(({ label }) => label);

	const phoneChrome = (
		<>
			{/* The header's button only says that a filter is on; this row says which. */}
			{(hasActive || !panel) && (
				<div className="flex shrink-0 items-center px-2">
					<button
						type="button"
						aria-haspopup="dialog"
						aria-label={
							hasActive ? `Filter, on: ${activeLabels.join(", ")}` : "Filter"
						}
						onClick={() => setOpen(true)}
						className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-md px-2 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
					>
						{!panel && (
							<Funnel
								className="size-4 shrink-0 text-muted-foreground"
								aria-hidden="true"
							/>
						)}
						{summaryChips}
					</button>
					{hasActive && (
						<Button
							variant="ghost"
							aria-label="Clear filters"
							onClick={onClear}
							className="h-11"
						>
							Clear
						</Button>
					)}
				</div>
			)}
			<SidePanel
				open={open}
				onClose={() => setOpen(false)}
				title="Filter"
				phone="sheet"
				footer={
					// It keeps its place, so nothing moves under the thumb.
					<Button
						variant="secondary"
						disabled={!hasActive}
						focusableWhenDisabled
						onClick={onClear}
						className="h-11 w-full aria-disabled:opacity-50"
					>
						Clear filters
					</Button>
				}
			>
				<DrawerChoices
					legend="Category"
					choices={categories}
					isOn={(id) => id === selectedCategory}
					onPick={onSelectCategory}
				/>
				<DrawerChoices
					legend="Show only"
					choices={filters}
					isOn={(id) => activeFilters.has(id)}
					onPick={onToggleFilter}
				/>
			</SidePanel>
		</>
	);

	return (
		<div className="flex h-full w-full flex-col overflow-hidden">
			{phone && !hideChrome && phoneChrome}
			{/* The toggle is a div-button (not a real <button>) so the Clear
			    control can be a real nested <button> without invalid
			    button-in-button nesting. */}
			{/* A `FilterPanelProvider` means the list header carries the caret, so
			    the sheet spends no row of its own on one. */}
			{!phone && !hideChrome && !panel && (
				// biome-ignore lint/a11y/useSemanticElements: nested <button> inside would be invalid button-in-button
				<div
					role="button"
					tabIndex={0}
					aria-expanded={open}
					aria-label={open ? "Collapse filters" : "Expand filters"}
					onClick={() => setOpen(!open)}
					onKeyDown={(e) => {
						if (!isSelfRowActivation(e)) return;
						e.preventDefault();
						setOpen(!open);
					}}
					className="flex h-12 w-full shrink-0 cursor-pointer items-center gap-1.5 overflow-x-hidden px-4 text-left hover:bg-card/70"
				>
					{summaryChips}
					{hasActive && (
						<button
							type="button"
							aria-label="Clear filters"
							onClick={(e) => {
								e.stopPropagation();
								onClear();
							}}
							className="flex size-6 items-center justify-center text-faint hover:text-muted-foreground"
						>
							<Close className="size-3" />
						</button>
					)}
					<ChevronDown
						className={cn(
							"ml-auto size-3 shrink-0 text-faint transition-transform duration-200",
							open ? "rotate-180" : "rotate-0",
						)}
					/>
				</div>
			)}
			{!phone && open && !hideChrome && (
				<div className="shrink-0">
					{categoryRow}
					{filterRow}
				</div>
			)}
			<div className="flex-1 overflow-y-auto">{children}</div>
		</div>
	);
}
