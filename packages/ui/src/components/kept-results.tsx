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
				stale && "opacity-60 transition-opacity delay-300 duration-200",
			)}
		>
			{children}
		</div>
	);
}

/** Says that an answer is on its way, in space the line already has. */
export function SearchingStatus({ searching }: { searching: boolean }) {
	return (
		<span role="status" className="shrink-0 text-xs text-muted-foreground">
			{searching && (
				<span className="px-2 transition-opacity delay-300 duration-200 starting:opacity-0">
					Searching…
				</span>
			)}
		</span>
	);
}
