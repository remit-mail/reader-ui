import { type CSSProperties, useId, useState } from "react";
import {
	ChevronDown,
	ChevronRight,
	CirclePause,
	TriangleAlert,
} from "../icons.js";
import { calendarColorValue } from "../lib/calendar-color.js";
import { cn } from "../lib/cn.js";
import { ACCOUNT_SERVICE_OFF_LABEL } from "./account-service-status.js";
import type { CalendarDescriptor } from "./calendar-types.js";
import { Checkbox } from "./ui/checkbox.js";

export interface CalendarListProps {
	calendars: CalendarDescriptor[];
	/** Ids currently drawn on the grid. Anything absent is off. */
	visible: ReadonlySet<string>;
	onToggle: (calendarId: string) => void;
	/** Ticks or clears a whole account in one go. */
	onToggleAccount?: (accountId: string, nextVisible: boolean) => void;
	/** Grows every row to a thumb target. */
	touch?: boolean;
	/** The calendar to scroll into view as the list opens. */
	reveal?: string;
	/** Accounts folded shut on mount. The list owns the state from there. */
	closedAccountIds?: string[];
	className?: string;
}

interface AccountGroup {
	accountId: string;
	accountLabel: string;
	calendars: CalendarDescriptor[];
}

function groupByAccount(calendars: CalendarDescriptor[]): AccountGroup[] {
	const order: string[] = [];
	const byAccount = new Map<string, AccountGroup>();
	for (const calendar of calendars) {
		let group = byAccount.get(calendar.accountId);
		if (!group) {
			group = {
				accountId: calendar.accountId,
				accountLabel: calendar.accountLabel,
				calendars: [],
			};
			byAccount.set(calendar.accountId, group);
			order.push(calendar.accountId);
		}
		group.calendars.push(calendar);
	}
	return order.map((id) => byAccount.get(id) as AccountGroup);
}

/**
 * The legend and the filter in one control, and always on screen. A calendar's
 * colour means nothing unless the thing that names the colour is visible at the
 * same time as the grid, so this never collapses into a popover or a settings
 * page — turning a calendar off is a first-class move, not a preference.
 *
 * An account folds shut behind its own caret, the way a mailbox account folds in
 * the nav. Folding is not filtering: a closed account's calendars stay on the
 * grid, and the tick that takes them off is the one under the caret.
 */
export function CalendarList({
	calendars,
	visible,
	onToggle,
	onToggleAccount,
	touch,
	reveal,
	closedAccountIds,
	className,
}: CalendarListProps) {
	const [closed, setClosed] = useState<ReadonlySet<string>>(
		() => new Set(closedAccountIds ?? []),
	);
	const toggleOpen = (accountId: string) =>
		setClosed((prev) => {
			const next = new Set(prev);
			if (!next.delete(accountId)) next.add(accountId);
			return next;
		});

	return (
		<div className={cn("flex flex-col gap-3", className)}>
			{groupByAccount(calendars).map((group) => {
				const allOn = group.calendars.every((c) => visible.has(c.id));
				const open = !closed.has(group.accountId);
				return (
					<section key={group.accountId} className="flex flex-col">
						<div className="flex items-center gap-2 px-3 pb-1">
							<button
								type="button"
								onClick={() => toggleOpen(group.accountId)}
								aria-expanded={open}
								className={cn(
									"flex min-w-0 flex-1 items-center gap-1.5 rounded-md text-left text-xs font-label text-faint outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
									touch && "min-h-11",
								)}
							>
								{open ? (
									<ChevronDown className="size-3 shrink-0" />
								) : (
									<ChevronRight className="size-3 shrink-0" />
								)}
								<span className="truncate">{group.accountLabel}</span>
							</button>
							{onToggleAccount && (
								<button
									type="button"
									onClick={() => onToggleAccount(group.accountId, !allOn)}
									className="rounded-md text-xs text-faint outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
								>
									{allOn ? "None" : "All"}
								</button>
							)}
						</div>
						{open &&
							group.calendars.map((calendar) => (
								<CalendarListRow
									key={calendar.id}
									calendar={calendar}
									checked={visible.has(calendar.id)}
									touch={touch}
									reveal={calendar.id === reveal}
									onToggle={() => onToggle(calendar.id)}
								/>
							))}
					</section>
				);
			})}
		</div>
	);
}

const scrollToRow = (row: HTMLElement | null) =>
	row?.scrollIntoView({ block: "center" });

function CalendarListRow({
	calendar,
	checked,
	touch,
	reveal,
	onToggle,
}: {
	calendar: CalendarDescriptor;
	checked: boolean;
	touch?: boolean;
	reveal: boolean;
	onToggle: () => void;
}) {
	const id = useId();
	const paused = calendar.sync === "paused";
	const syncError = calendar.syncError ?? "";
	return (
		<div ref={reveal ? scrollToRow : undefined} className="flex flex-col">
			<label
				htmlFor={id}
				className={cn(
					"flex cursor-pointer items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground",
					touch ? "min-h-11" : "min-h-8",
				)}
			>
				<Checkbox
					id={id}
					checked={checked}
					onCheckedChange={onToggle}
					style={{ "--c": calendarColorValue(calendar.color) } as CSSProperties}
					className="border-(--c) data-checked:border-(--c) data-checked:bg-(--c) dark:data-checked:bg-(--c)"
				/>
				<span className="min-w-0 flex-1 truncate">{calendar.name}</span>
				{paused && (
					<CirclePause className="size-3.5 shrink-0 text-faint" aria-hidden />
				)}
				{syncError !== "" && (
					<TriangleAlert
						className="size-3.5 shrink-0 text-destructive"
						aria-hidden
					/>
				)}
			</label>
			{paused && (
				<span className="sr-only">{`${calendar.name}: ${ACCOUNT_SERVICE_OFF_LABEL.Calendar}`}</span>
			)}
			{syncError !== "" && (
				<p className="px-3 pb-1 text-xs text-destructive">
					<span className="block pl-6.5">{`Not refreshed: ${syncError}`}</span>
				</p>
			)}
		</div>
	);
}
