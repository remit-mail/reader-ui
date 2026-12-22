import { useEffect, useState } from "react";
import { Button } from "./ui/button.js";

export interface UndoLineProps {
	/** What happened, such as "Moved to Archive". */
	title: string;
	/** Absent while the undo runs, and then the line waits for it. */
	onUndo?: () => void;
	/** The line has had its time. */
	onExpire: () => void;
	durationMs?: number;
}

/**
 * The last action on mail, with its undo, as one line just above the bar at the
 * bottom of a phone. It lies over the page, so nothing moves when it comes or
 * goes. It stays while a finger or the keyboard is on it.
 */
export function UndoLine({
	title,
	onUndo,
	onExpire,
	durationMs = 10_000,
}: UndoLineProps) {
	const [held, setHeld] = useState(false);

	// `onUndo` belongs to one action, so the next action's line starts afresh.
	useEffect(() => {
		if (held || !onUndo) return;
		const timer = setTimeout(onExpire, durationMs);
		return () => clearTimeout(timer);
	}, [held, onUndo, onExpire, durationMs]);

	return (
		// biome-ignore lint/a11y/noNoninteractiveElementInteractions: the handlers only pause the timer
		<div
			role="status"
			onPointerDown={() => setHeld(true)}
			onPointerUp={() => setHeld(false)}
			onPointerCancel={() => setHeld(false)}
			onFocus={() => setHeld(true)}
			onBlur={() => setHeld(false)}
			// The right side leaves room for the round Compose button.
			className="fixed right-22 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-4 z-[60] flex min-h-12 items-center gap-2 rounded-lg bg-foreground pr-1 pl-4 text-sm text-background shadow-float"
		>
			<span className="min-w-0 flex-1 truncate">{title}</span>
			{onUndo && (
				<Button
					variant="ghost"
					className="h-11 px-3 font-semibold text-background"
					onClick={onUndo}
				>
					Undo
				</Button>
			)}
		</div>
	);
}
