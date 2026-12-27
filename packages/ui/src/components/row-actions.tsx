import type { ReactNode } from "react";
import { LoaderCircle } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

const spinner = (): ReactNode => (
	<LoaderCircle className="size-3.5 animate-spin" />
);

export interface RowAction {
	label: string;
	onClick: () => void;
	icon?: ReactNode;
	variant?: "secondary" | "ghost";
	busy?: boolean;
	/** Replaces the label while busy (e.g. "Redirecting…"). */
	busyLabel?: string;
	/** Render the label visually hidden, leaving an icon-only button. */
	iconOnly?: boolean;
}

export interface RowDestructiveAction {
	label: string;
	onClick: () => void;
	icon?: ReactNode;
	busy?: boolean;
	busyLabel?: string;
	iconOnly?: boolean;
}

export interface RowActionsProps {
	/** Secondary actions, rendered before the destructive one. */
	actions?: RowAction[];
	/** The single destructive action (delete / remove). */
	destructive?: RowDestructiveAction;
	className?: string;
}

const actionLabel = (label: string, iconOnly?: boolean): ReactNode =>
	iconOnly ? <span className="sr-only">{label}</span> : label;

/**
 * One shared per-row action cluster. Secondary actions plus an optional
 * destructive action; the surface that owns it asks before it acts. Never a naked destructive icon, never a
 * disabled control — busy state uses `aria-busy`.
 */
export function RowActions({
	actions = [],
	destructive,
	className,
}: RowActionsProps) {
	return (
		<div className={cn("flex items-center gap-2", className)}>
			{actions.map((action) => (
				<Button
					key={action.label}
					variant={action.variant ?? "ghost"}
					size="sm"
					aria-busy={action.busy}
					aria-label={action.iconOnly ? action.label : undefined}
					onClick={() => {
						if (action.busy) return;
						action.onClick();
					}}
				>
					{action.busy ? spinner() : action.icon}
					{action.busy && action.busyLabel
						? action.busyLabel
						: actionLabel(action.label, action.iconOnly)}
				</Button>
			))}
			{destructive && (
				<Button
					variant="ghost"
					size="sm"
					aria-busy={destructive.busy}
					aria-label={destructive.iconOnly ? destructive.label : undefined}
					onClick={() => {
						if (destructive.busy) return;
						destructive.onClick();
					}}
				>
					{destructive.busy ? spinner() : destructive.icon}
					{destructive.busy && destructive.busyLabel
						? destructive.busyLabel
						: actionLabel(destructive.label, destructive.iconOnly)}
				</Button>
			)}
		</div>
	);
}
