import {
	createContext,
	type ReactNode,
	type RefObject,
	useCallback,
	useContext,
	useMemo,
	useRef,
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
	 * exactly where they are. A search takes the filter's place, and swapping the
	 * children's parent for a plain container instead would remount everything
	 * under it — including a search field being typed into.
	 *
	 * On a phone a filter that is on keeps its row and its drawer, because it
	 * still limits the search.
	 */
	hideChrome?: boolean;
	/**
	 * The list rendered below the filter. The expanded panel is inline: it pushes
	 * this content down (the list reflows), it does not overlay it. On a phone it
	 * comes up over the list as a drawer.
	 */
	children?: React.ReactNode;
}

type FilterConfig = Omit<FilterSheetProps, "children">;

const activeCategory = ({ categories, selectedCategory }: FilterConfig) =>
	categories.slice(1).find((c) => c.id === selectedCategory);

export const isNarrowing = (filter: FilterConfig): boolean =>
	activeCategory(filter) !== undefined || filter.activeFilters.size > 0;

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
	/** The filter of the sheet that is mounted, if one is. */
	filter: FilterConfig | undefined;
	searching: boolean;
	/** The phone's filter button in the header, which takes the focus after Clear. */
	toggleRef: RefObject<HTMLButtonElement | null>;
}

const FilterPanelCtx = createContext<FilterPanelState | null>(null);

/**
 * Shares one filter panel's open state between a list header and the sheet
 * under it, which are siblings in the tree. Wrap both: the header renders a
 * `FilterToggle`, the sheet drops its own trigger row, and the sheet keeps its
 * filter state exactly where it already lives.
 *
 * `filter` is the mounted sheet's own filter, or `undefined` while no sheet is
 * mounted, and the caret stands down for as long as there is no panel behind
 * it. It is required: a view whose
 * body is sometimes something else — a skeleton, an empty state, an error —
 * would otherwise inherit a caret over nothing by saying nothing. Compute it
 * from what the body renders, in the same pass that renders it.
 *
 * While `searching` the caret stands down too, and `FilterSummary` says at every
 * width which filter limits the search.
 *
 * `open`/`onOpenChange` hand the panel's state to the host, for a view whose
 * second surface — the phone search takeover — replaces this provider while it
 * is up. Omit both and the provider keeps the state itself.
 */
export function FilterPanelProvider({
	children,
	filter,
	searching = false,
	open: openProp,
	onOpenChange,
}: {
	children?: ReactNode;
	filter: FilterConfig | undefined;
	searching?: boolean;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}) {
	const [internalOpen, setInternalOpen] = useState(false);
	const toggleRef = useRef<HTMLButtonElement>(null);
	const open = openProp ?? internalOpen;
	const setOpen = useCallback(
		(next: boolean) => {
			if (openProp === undefined) setInternalOpen(next);
			onOpenChange?.(next);
		},
		[openProp, onOpenChange],
	);
	const value = useMemo(
		() => ({ open, setOpen, filter, searching, toggleRef }),
		[open, setOpen, filter, searching],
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
 * provider reports no sheet or a search — there is no panel to open.
 */
export function FilterToggle() {
	const panel = useContext(FilterPanelCtx);
	const phone = useMatchMedia(PHONE_MEDIA_QUERY);
	if (!panel?.filter || panel.searching) return null;
	const { open, setOpen } = panel;
	const active = isNarrowing(panel.filter);
	if (phone)
		return (
			<Button
				ref={panel.toggleRef}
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
		<Button
			variant="ghost"
			size="icon-xs"
			onClick={() => setOpen(!open)}
			aria-expanded={open}
			aria-label={open ? "Collapse filters" : "Expand filters"}
			title="Filters"
			className={cn(
				"aria-expanded:not-hover:bg-transparent",
				active
					? "text-link aria-expanded:not-hover:text-link"
					: "text-faint aria-expanded:not-hover:text-faint",
			)}
		>
			<ChevronDown
				className={cn(
					"size-3 transition-transform duration-200",
					open ? "rotate-180" : "rotate-0",
				)}
			/>
		</Button>
	);
}

function FilterChoices<Choice extends FilterSheetFilter>({
	label,
	choices,
	isOn,
	onPick,
	drawer,
	rowClass,
	chipClass,
	chip = ({ label }) => label,
	children,
}: {
	label: string;
	choices: Choice[];
	isOn: (id: string) => boolean;
	onPick: (id: string) => void;
	drawer: boolean;
	rowClass: string;
	chipClass: (on: boolean) => string;
	chip?: (choice: Choice) => ReactNode;
	children?: ReactNode;
}) {
	return (
		<fieldset
			aria-label={label}
			className={cn(
				"min-w-0 flex flex-wrap items-center",
				drawer ? "gap-2" : cn("gap-1.5 px-4 pt-1.5", rowClass),
			)}
		>
			{drawer && (
				<legend className="pb-2 text-sm text-muted-foreground">{label}</legend>
			)}
			{choices.map((choice) => {
				const on = isOn(choice.id);
				return (
					<Button
						key={choice.id}
						variant={null}
						size={null}
						aria-pressed={on}
						onClick={() => onPick(choice.id)}
						className={
							drawer
								? // A bold label is wider, and could push the next one to a new line.
									cn(
										drawerChipClass(on),
										"border font-normal",
										on ? "border-link" : "border-transparent",
									)
								: cn("rounded-full", chipClass(on))
						}
					>
						{drawer ? choice.label : chip(choice)}
					</Button>
				);
			})}
			{!drawer && children}
		</fieldset>
	);
}

function ActiveChips({ filter }: { filter: FilterConfig }) {
	const category = activeCategory(filter);
	return (
		<>
			{category && (
				<Badge variant={category.variant ?? "secondary"}>
					{category.label}
				</Badge>
			)}
			{filter.filters
				.filter((f) => filter.activeFilters.has(f.id))
				.map((f) => (
					<span
						key={f.id}
						className="inline-flex items-center rounded-full border border-link tint [--c:var(--fabric-accent)] px-2 py-0.5 text-xs font-medium"
					>
						{f.label}
					</span>
				))}
		</>
	);
}

/** Which filter is on, a tap from its drawer, and the way to clear it. */
function PhoneFilterRow({
	filter,
	onOpen,
	toggleRef,
}: {
	filter: FilterConfig;
	onOpen: () => void;
	/** Takes the focus after Clear, when this row goes away with the filter. */
	toggleRef?: RefObject<HTMLButtonElement | null>;
}) {
	const on = isNarrowing(filter);
	const openRef = useRef<HTMLButtonElement>(null);
	return (
		<div className="flex shrink-0 items-center px-2">
			<Button
				ref={openRef}
				variant="ghost"
				aria-haspopup="dialog"
				onClick={onOpen}
				className="h-auto min-h-11 min-w-0 flex-1 border-0 flex-wrap justify-start px-2 py-1 font-normal"
			>
				{on ? (
					<>
						<span className="sr-only">Filter, on:</span>
						<ActiveChips filter={filter} />
					</>
				) : (
					<>
						<Funnel
							className="size-4 text-muted-foreground"
							aria-hidden="true"
						/>
						Filter
					</>
				)}
			</Button>
			{on && (
				<Button
					variant="ghost"
					aria-label="Clear filters"
					onClick={() => {
						filter.onClear();
						(toggleRef ?? openRef).current?.focus();
					}}
					className="h-11"
				>
					Clear
				</Button>
			)}
		</div>
	);
}

/**
 * The filter that is on, for a list header to render under its title. On a phone
 * the drawer is closed, so the header is where a reader sees and clears it. On a
 * wider screen that is the caret's job, until a search takes the caret away.
 */
export function FilterSummary() {
	const panel = useContext(FilterPanelCtx);
	const phone = useMatchMedia(PHONE_MEDIA_QUERY);
	if (!panel?.filter || !isNarrowing(panel.filter)) return null;
	if (phone)
		return (
			<PhoneFilterRow
				filter={panel.filter}
				onOpen={() => panel.setOpen(true)}
				toggleRef={panel.toggleRef}
			/>
		);
	if (!panel.searching) return null;
	return (
		<div className="flex shrink-0 items-center gap-1.5 px-4 pb-1.5">
			<div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
				<span className="sr-only">Filter, on:</span>
				<ActiveChips filter={panel.filter} />
			</div>
			<Button
				variant="ghost"
				size="sm"
				aria-label="Clear filters"
				onClick={panel.filter.onClear}
				className="min-h-11 desktop:min-h-7"
			>
				Clear
			</Button>
		</div>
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

	const filter: FilterConfig = {
		categories,
		filters,
		selectedCategory,
		activeFilters,
		onSelectCategory,
		onToggleFilter,
		onClear,
	};
	const hasActive = isNarrowing(filter);

	const summaryChips = hasActive ? (
		<ActiveChips filter={filter} />
	) : (
		<span className="text-xs text-faint">Filters</span>
	);

	const choices = (
		<>
			<FilterChoices
				label={phone ? "Category" : "Categories"}
				choices={categories}
				isOn={(id) => id === selectedCategory}
				onPick={onSelectCategory}
				drawer={phone}
				rowClass="pb-1.5"
				chipClass={(on) =>
					cn(
						"h-6.5 border-0",
						on
							? "opacity-100 ring-1 ring-link"
							: "opacity-60 hover:opacity-100",
					)
				}
				chip={({ variant, label }) => (
					<Badge variant={variant ?? "secondary"}>{label}</Badge>
				)}
			/>
			<FilterChoices
				label={phone ? "Show only" : "Attributes"}
				choices={filters}
				isOn={(id) => activeFilters.has(id)}
				onPick={onToggleFilter}
				drawer={phone}
				rowClass="pb-2"
				chipClass={(on) =>
					cn(
						"px-2.5 py-0.5 text-xs",
						on
							? "border-link tint [--c:var(--fabric-accent)]"
							: "border-border font-normal text-muted-foreground hover:border-input",
					)
				}
			>
				{hasActive && (
					<Button
						variant="ghost"
						size="xs"
						onClick={onClear}
						className="ml-auto h-auto border-0 px-1 font-normal text-faint"
					>
						<Close className="size-3" />
						Clear
					</Button>
				)}
			</FilterChoices>
		</>
	);

	const phoneChrome = (
		<>
			{!panel && (!hideChrome || hasActive) && (
				<PhoneFilterRow filter={filter} onOpen={() => setOpen(true)} />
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
				{choices}
			</SidePanel>
		</>
	);

	return (
		<div className="flex h-full w-full flex-col overflow-hidden">
			{phone && phoneChrome}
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
						<Button
							variant="ghost"
							size="icon-xs"
							aria-label="Clear filters"
							onClick={(e) => {
								e.stopPropagation();
								onClear();
							}}
							className="text-faint"
						>
							<Close className="size-3" />
						</Button>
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
				<div className="shrink-0">{choices}</div>
			)}
			<div className="flex-1 overflow-y-auto">{children}</div>
		</div>
	);
}
