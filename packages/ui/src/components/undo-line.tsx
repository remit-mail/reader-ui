import { useEffect, useState } from "react";
import { Button } from "./ui/button.js";

export interface UndoLineProps {
	/** What happened, such as "Moved to Archive". */
	title: string;
	/** Absent while the undo runs, and then the line waits for it. */
	onUndo?: () => void;
	/** The line has had its time. */
	onExpire: () => void;
	/** When its time is up, as `Date.now()` counts. It keeps that time on the next bar. */
	expiresAt: number;
}

/**
 * The last action on mail, with its undo, as one line. It goes in the `notice`
 * of the phone's bar: on top of the bar and as wide. It lies over the page, so
 * nothing moves when it comes or goes. It stays while a finger or the keyboard is
 * on it.
 */
export function UndoLine({
	title,
	onUndo,
	onExpire,
	expiresAt,
}: UndoLineProps) {
	const [held, setHeld] = useState<boolean>();

	useEffect(() => {
		if (held || !onUndo) return;
		// A finger that let go late still gets its tap on Undo.
		const least = held === false ? 1_000 : 0;
		const timer = setTimeout(onExpire, Math.max(expiresAt - Date.now(), least));
		return () => clearTimeout(timer);
	}, [held, onUndo, onExpire, expiresAt]);

	return (
		// biome-ignore lint/a11y/noNoninteractiveElementInteractions: the handlers only pause the timer
		<div
			role="status"
			onPointerDown={() => setHeld(true)}
			onPointerUp={() => setHeld(false)}
			onPointerCancel={() => setHeld(false)}
			onFocus={() => setHeld(true)}
			onBlur={() => setHeld(false)}
			className="flex min-h-12 items-center gap-2 rounded-lg bg-foreground pr-1 pl-4 text-sm text-background shadow-float transition-[translate,opacity] duration-200 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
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
