import type { ReactNode } from "react";
import { cn } from "../lib/cn.js";

/**
 * Results that stay on screen while the answer to a changed search is on its
 * way. They fade when that takes longer than a moment, and come back at once.
 */
export function KeptResults({
	stale = false,
	className,
	children,
}: {
	/** They answer the search before this one. */
	stale?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div
			aria-busy={stale || undefined}
			className={cn(
				className,
				stale && "opacity-70 transition-opacity delay-300 duration-200",
			)}
		>
			{children}
		</div>
	);
}

/**
 * For a phone's search field, whose lines below are all results: over the end of
 * the field, so nothing moves with a letter.
 */
export const SEARCHING_OVER_FIELD =
	"pointer-events-none absolute inset-y-1 right-1 flex items-center rounded-sm bg-background";

/** Says that an answer is on its way, in space the line already has. */
export function SearchingStatus({
	searching,
	className,
}: {
	searching: boolean;
	className?: string;
}) {
	return (
		<span
			role="status"
			className={cn("shrink-0 text-xs text-muted-foreground", className)}
		>
			{searching && (
				<span className="px-2 transition-opacity delay-300 duration-200 starting:opacity-0">
					Searching…
				</span>
			)}
		</span>
	);
}
