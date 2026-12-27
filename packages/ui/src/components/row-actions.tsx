import type { ReactNode } from "react";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

export interface RowAction {
	label: string;
	onClick: () => void;
	icon?: ReactNode;
	variant?: "secondary" | "ghost";
	/** Render the label visually hidden, leaving an icon-only button. */
	iconOnly?: boolean;
}

export interface RowDestructiveAction {
	label: string;
	onClick: () => void;
	icon?: ReactNode;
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
 * destructive action; the surface that owns it asks before it acts. Never a
 * naked destructive icon, never a disabled control.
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
					aria-label={action.iconOnly ? action.label : undefined}
					onClick={action.onClick}
				>
					{action.icon}
					{actionLabel(action.label, action.iconOnly)}
				</Button>
			))}
			{destructive && (
				<Button
					variant="ghost"
					size="sm"
					aria-label={destructive.iconOnly ? destructive.label : undefined}
					onClick={destructive.onClick}
				>
					{destructive.icon}
					{actionLabel(destructive.label, destructive.iconOnly)}
				</Button>
			)}
		</div>
	);
}
