import {
	AppShell,
	Button,
	ComfortableRowBody,
	cn,
	comfortableRowClass,
	SelectionTopBar,
	type ThreadRowData,
} from "@remit/ui";
import { ArrowLeft } from "@remit/ui/icons";
import type { ReactNode } from "react";

export const nothing = () => undefined;

/** The app's own shell on a phone: one pane, and the bar over its foot. */
export function PhoneScreen({
	bar,
	children,
}: {
	bar: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="h-dvh">
			<AppShell tabBar={bar}>
				<div className="safe-area-frame flex h-full flex-col overflow-hidden bg-background pb-0">
					{children}
				</div>
			</AppShell>
		</div>
	);
}

/** The top line of a list, with the Select button that lists have today. */
export function ListTop({
	title,
	onSelect,
}: {
	title: string;
	onSelect: () => void;
}) {
	return (
		<SelectionTopBar
			title={title}
			count={0}
			onSelect={onSelect}
			onCancel={nothing}
			onDelete={nothing}
			selectAll={{ checked: false, onChange: nothing }}
		/>
	);
}

/** The top line while ticking: one line, so no row moves when it starts or ends. */
export function SelectingTop({
	count,
	all,
	onToggleAll,
	onCancel,
}: {
	count: number;
	all: boolean;
	onToggleAll: () => void;
	onCancel: () => void;
}) {
	return (
		<div className="flex h-10 shrink-0 items-center gap-1 px-3">
			<Button
				variant="ghost"
				size="icon-lg"
				aria-label="Cancel selection"
				onClick={onCancel}
				className="-ml-2 size-11 shrink-0"
			>
				<ArrowLeft className="size-5" />
			</Button>
			<h1
				role="status"
				className="min-w-0 flex-1 truncate px-1 text-sm font-label"
			>
				{count === 0 ? "Select messages" : `${count} selected`}
			</h1>
			<Button variant="ghost" className="h-11 shrink-0" onClick={onToggleAll}>
				{all ? "Deselect all" : "Select all"}
			</Button>
		</div>
	);
}

export function MailRow({
	mail,
	ticked,
	isSelecting,
	onTick,
	after,
}: {
	mail: ThreadRowData;
	ticked: boolean;
	isSelecting: boolean;
	onTick: () => void;
	/** Stands at the right end of the row. */
	after?: ReactNode;
}) {
	return (
		<div className="flex items-center">
			<button
				type="button"
				aria-pressed={isSelecting ? ticked : undefined}
				onClick={isSelecting ? onTick : undefined}
				className={cn(
					comfortableRowClass({}),
					"min-w-0 flex-1 select-none",
					ticked && "tint [--c:var(--fabric-primary)]",
				)}
			>
				<ComfortableRowBody
					thread={mail}
					selection={{
						checked: ticked,
						alwaysVisible: isSelecting,
						onToggle: (event) => {
							event.preventDefault();
							event.stopPropagation();
							onTick();
						},
					}}
				/>
			</button>
			{after}
		</div>
	);
}
