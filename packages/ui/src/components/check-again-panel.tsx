import { type KeyboardEvent, useEffect, useRef } from "react";
import { Button } from "./ui/button.js";
import { Progress } from "./ui/progress.js";

export interface CheckAgainPanelProps {
	checked: number;
	total: number;
	onStop: () => void;
}

/**
 * Progress of Check again over a selection, with the way to end it. Remit sends
 * ten at a time; the run lives in memory and ends with the page.
 */
export function CheckAgainPanel({
	checked,
	total,
	onStop,
}: CheckAgainPanelProps) {
	const stopRef = useRef<HTMLButtonElement>(null);
	// A run that is under way leaves the focus alone when another page takes it over.
	const starts = checked === 0;
	useEffect(() => {
		if (starts) stopRef.current?.focus();
	}, [starts]);

	const stopOnEscape = (event: KeyboardEvent<HTMLElement>) => {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		onStop();
	};

	return (
		<section
			aria-label="Check again"
			onKeyDown={stopOnEscape}
			className="w-full max-w-md space-y-3 rounded-lg border border-border bg-card p-4 text-dense shadow-lg"
		>
			<p
				aria-live="polite"
				className="font-semibold text-foreground tabular-nums"
			>
				{`Checked ${checked.toLocaleString()} of ${total.toLocaleString()}`}
			</p>
			<Progress value={checked} max={total} aria-label="Messages checked" />
			<p className="text-muted-foreground">
				Remit sends ten at a time and waits for each answer. Keep this page open
				until it finishes.
			</p>
			<Button
				ref={stopRef}
				variant="secondary"
				className="min-h-11 desktop:min-h-8"
				onClick={onStop}
			>
				Stop
			</Button>
		</section>
	);
}
