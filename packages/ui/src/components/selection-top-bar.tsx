import type { ReactNode } from "react";
import {
	ArrowLeft,
	FolderInput,
	LoaderCircle,
	MailOpen,
	RefreshCw,
	ShieldAlert,
	Sparkles,
	Trash,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import { OverflowMenu, type OverflowMenuItem } from "./overflow-menu.js";
import { Alert, AlertDescription } from "./ui/alert.js";
import { Button } from "./ui/button.js";
import { Checkbox } from "./ui/checkbox.js";
import { Label } from "./ui/label.js";
import { Progress } from "./ui/progress.js";

const formatCount = (n: number): string => n.toLocaleString();

export interface SelectionTopBarNoticeAction {
	label: string;
	onClick: () => void;
}

export interface SelectionTopBarNotice {
	tone: "info" | "danger" | "warning";
	text: string;
	action?: SelectionTopBarNoticeAction;
}

export interface SelectionTopBarSelectAll {
	checked: boolean;
	indeterminate?: boolean;
	/** No rows to tick. The control keeps its place, so the bar does not shift. */
	disabled?: boolean;
	onChange: () => void;
}

export interface SelectionTopBarProps {
	/** Names the surface while nothing is ticked — the mailbox, the unified inbox. */
	title: string;
	count: number;
	/** Ticking has started, also while nothing is ticked yet. */
	selecting?: boolean;
	/** Starts ticking, from a button that only a phone shows: its rows have no checkbox. */
	onSelect?: () => void;
	/** Leaves selection, from the back arrow at the head of the bar. */
	onCancel: () => void;
	onDelete: () => void;
	/**
	 * Opens the wizard on Move. Omitted where a destination cannot be resolved —
	 * a selection spanning accounts, or a surface with no owning mailbox.
	 */
	onMove?: () => void;
	/** Opens Organize for the selection. Omitted where organize cannot be
	 *  scoped to one account. */
	onOrganize?: () => void;
	/** Moves the selection to Junk. Omitted in Junk itself, or with no Junk
	 *  folder appointed. */
	onJunk?: () => void;
	/** Optional — dropped from the overflow menu while `isBusy`. */
	onMarkRead?: () => void;
	/** Runs the spam check again over the selection, ten messages at a time. */
	onCheckAgain?: () => void;
	/**
	 * The list header's own chrome, rendered only while nothing is ticked: the
	 * unread count beside the title, the filter and the refresh button.
	 * The bar is the list header, so these live here rather than on a second
	 * row above it.
	 */
	titleMeta?: ReactNode;
	/**
	 * The expanded search field, which owns the title's place for as long as it
	 * is up. Idle only — a ticked row hands the row back to the count.
	 */
	searchField?: ReactNode;
	/**
	 * A row below the action row, up only while nothing is ticked — the
	 * search's make-this-a-filter affordance, or the filter that is on. A selection's own verbs take the
	 * bar over, so the second way into the same wizard stands down.
	 */
	idleSlot?: ReactNode;
	/**
	 * Extra rows at the foot of the overflow menu — the apply-label picker,
	 * whose list belongs to the account rather than to the bar. Withdrawn while
	 * `isBusy` or `isCounting`, like the other overflow verbs.
	 */
	overflowSlot?: ReactNode;
	/**
	 * True while a delete or move mutation is in flight. Delete shows a spinner
	 * and every other verb drops out — nothing here disables, states that
	 * cannot act are hidden instead.
	 */
	isBusy?: boolean;
	/**
	 * True while a search result set is still paging to find its total. Hides
	 * the verbs — the count they would act on isn't known yet.
	 */
	isCounting?: boolean;
	/**
	 * The labelled select-all control. Inline in the bar from 768px up, whether
	 * or not anything is ticked; below that it takes a second row while
	 * selecting, so row one stays a count and a row of verbs. `indeterminate`
	 * renders the some-selected tri-state.
	 */
	selectAll?: SelectionTopBarSelectAll;
	/**
	 * Overrides the default "{count} messages selected" text. Required once the
	 * count's scope is anything other than "every loaded row is selected" —
	 * an escalated selection ("All 3,412 matching \"npm\" selected"), a
	 * counting state ("Counting matches…"), or bulk-delete progress
	 * ("Deleting 1,200 of 3,412…"). When `selectAll.checked` is true and this
	 * is omitted, the default text names the loaded-scope itself ("All 47
	 * loaded selected") rather than a bare count — a ticked select-all box
	 * next to a bare number reads as "everything", which is only true for the
	 * escalated case.
	 */
	statusLabel?: string;
	/**
	 * Determinate progress for a bulk operation in flight (e.g. a chunked
	 * delete). Renders a progress bar below the action row. Independent of
	 * `notice` — a caller can show progress and a notice at the same time.
	 */
	progress?: { value: number; max: number };
	/**
	 * Toned status line below the action row, sometimes carrying an action
	 * button — a cross-account move restriction, a "Select all N matching…"
	 * escalation, or a "Stop" during counting.
	 */
	notice?: SelectionTopBarNotice;
}

/** Words, not a bare box: a tick with no legend never says what "all" covers. */
function SelectAllToggle({
	selectAll,
	selecting,
	className,
}: {
	selectAll: SelectionTopBarSelectAll;
	selecting: boolean;
	className: string;
}) {
	return (
		<Label
			className={cn(
				"min-h-11 text-primary",
				selectAll.disabled ? "opacity-50" : "cursor-pointer",
				className,
			)}
		>
			<Checkbox
				checked={selectAll.checked}
				indeterminate={selectAll.indeterminate}
				disabled={selectAll.disabled}
				onCheckedChange={selectAll.onChange}
			/>
			<span className="sr-only @xs:not-sr-only">
				{selectAll.checked && selecting ? "Deselect all" : "Select all"}
			</span>
		</Label>
	);
}

/**
 * The list header and the selection action bar, as one surface. With nothing
 * ticked it names the mailbox; from the first ticked row it carries the count
 * and the verbs in place of that title, in the same place at the top of the
 * pane.
 *
 * Delete, Move and Organize carry a glyph; Junk, Mark read and whatever
 * `overflowSlot` adds live in the overflow menu. Select-all is a labelled control — permanent from 768px up,
 * where row one has the room to carry it, and a second row below that, where
 * row one is a count and the verbs. A back arrow leaves selection at every
 * width, so a partial selection is always one press from being dropped.
 */
export function SelectionTopBar({
	title,
	count,
	selecting: isSelecting = false,
	onSelect,
	onCancel,
	onDelete,
	onMove,
	onOrganize,
	onJunk,
	onMarkRead,
	onCheckAgain,
	titleMeta,
	searchField,
	idleSlot,
	overflowSlot,
	isBusy = false,
	isCounting = false,
	selectAll,
	statusLabel,
	progress,
	notice,
}: SelectionTopBarProps) {
	const selecting = isSelecting || count > 0 || isCounting;
	const canAct = count > 0 && !isBusy && !isCounting;
	const defaultLabel =
		count === 0
			? "Select messages"
			: selectAll?.checked
				? `All ${formatCount(count)} loaded selected`
				: `${formatCount(count)} ${count === 1 ? "message" : "messages"} selected`;

	const overflowItems: OverflowMenuItem[] = [];
	if (onJunk && canAct) {
		overflowItems.push({
			key: "junk",
			label: "Junk",
			icon: <ShieldAlert className="size-4" />,
			onSelect: onJunk,
		});
	}
	if (onMarkRead && canAct) {
		overflowItems.push({
			key: "mark-read",
			label: "Mark read",
			icon: <MailOpen className="size-4" />,
			onSelect: onMarkRead,
		});
	}
	if (onCheckAgain && canAct) {
		overflowItems.push({
			key: "check-again",
			label: "Check again",
			icon: <RefreshCw className="size-4" />,
			onSelect: onCheckAgain,
		});
	}
	return (
		<header
			data-selection-bar=""
			className="@container relative flex shrink-0 flex-col"
		>
			<div
				data-selection-bar-row="actions"
				className="flex h-12 items-center gap-1 px-3 md:h-10 md:px-4"
			>
				{selecting && (
					<Button
						variant="ghost"
						size="icon-lg"
						onClick={onCancel}
						aria-label="Cancel selection"
						className="size-11 -ml-2 shrink-0"
					>
						<ArrowLeft className="size-5" />
					</Button>
				)}
				{selectAll && (
					<SelectAllToggle
						selectAll={selectAll}
						selecting={selecting}
						className="hidden shrink-0 pr-2 md:flex"
					/>
				)}
				{selecting ? (
					<span
						data-selection-count=""
						className="min-w-0 flex-1 truncate px-1 text-dense font-medium text-foreground"
						role="status"
						aria-live="polite"
					>
						{statusLabel ?? defaultLabel}
					</span>
				) : searchField ? (
					<div className="flex min-w-0 flex-1 items-center gap-1">
						{searchField}
					</div>
				) : (
					<>
						<h1 className="min-w-0 flex-1 truncate px-1 text-sm font-label">
							{title}
						</h1>
						{titleMeta}
					</>
				)}
				{!selecting && onSelect && (
					<Button
						variant="ghost"
						size="lg"
						onClick={onSelect}
						disabled={selectAll?.disabled}
						className="h-11 shrink-0 md:hidden"
					>
						Select
					</Button>
				)}
				{count > 0 && !isCounting && (
					<>
						<Button
							variant="ghost"
							size="icon-lg"
							onClick={isBusy ? undefined : onDelete}
							aria-label="Move selected messages to Trash"
							aria-busy={isBusy || undefined}
							className="size-11 shrink-0"
						>
							{isBusy ? (
								<LoaderCircle className="size-5 animate-spin" />
							) : (
								<Trash className="size-5 text-destructive" />
							)}
						</Button>
						{!isBusy && onMove && (
							<Button
								variant="ghost"
								size="icon-lg"
								onClick={onMove}
								aria-label="Move selected messages"
								className="size-11 shrink-0"
							>
								<FolderInput className="size-5" />
							</Button>
						)}
						{!isBusy && onOrganize && (
							<Button
								variant="ghost"
								size="icon-lg"
								onClick={onOrganize}
								aria-label="Organize selected messages"
								className="size-11 shrink-0"
							>
								<Sparkles className="size-5" />
							</Button>
						)}
					</>
				)}
				{selecting && (
					<OverflowMenu label="More actions" items={overflowItems}>
						{canAct && overflowSlot}
					</OverflowMenu>
				)}
			</div>
			{!selecting && idleSlot}
			{selecting && selectAll && (
				<div
					data-selection-bar-row="select-all"
					className="px-3 pb-2 md:hidden"
				>
					<SelectAllToggle
						selectAll={selectAll}
						selecting={selecting}
						className="w-full"
					/>
				</div>
			)}
			{progress && progress.max > 0 && (
				// In the gap under Stop, so the list doesn't move when a run starts or ends.
				<div className="absolute inset-x-3 bottom-0.5">
					<Progress
						value={progress.value}
						max={progress.max}
						aria-label="Messages done"
					/>
				</div>
			)}
			{notice && (
				<Alert
					data-selection-notice=""
					variant={notice.tone === "danger" ? "destructive" : "default"}
					role="status"
					className="mx-3 mb-2 w-auto"
				>
					<AlertDescription className="flex items-center justify-between gap-2">
						{notice.text && <span>{notice.text}</span>}
						{notice.action && (
							<Button
								variant="secondary"
								size="sm"
								className="min-h-11 desktop:min-h-7"
								onClick={notice.action.onClick}
							>
								{notice.action.label}
							</Button>
						)}
					</AlertDescription>
				</Alert>
			)}
		</header>
	);
}
