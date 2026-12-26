import { Check, Clock, TriangleAlert } from "../icons.js";
import { cn } from "../lib/cn.js";
import type { CalendarClashCheck } from "./calendar-types.js";
import { Button } from "./ui/button.js";

/**
 * What a span would cost, stated before the answer rather than after it. Every
 * mail client offers Accept; none of them can say what saying yes runs into,
 * because none of them owns the calendar the answer lands in. The clear case is
 * drawn too — silence there would read as "not checked", and so are the moment
 * before the calendars were read and a check that failed.
 */

export interface CalendarClashStripProps {
	/** "saving" while an answer is on its way, which can change what is booked. */
	clashes: CalendarClashCheck | "saving";
	/** Reads the calendars again after a check that failed. */
	onCheckAgain?: () => void;
	/**
	 * Keeps one height whatever there is to say, for a strip with buttons under
	 * it: a clash that comes in late must not move them away from a finger.
	 */
	steady?: boolean;
	className?: string;
}

export function CalendarClashStrip({
	clashes,
	onCheckAgain,
	steady = false,
	className,
}: CalendarClashStripProps) {
	if (typeof clashes === "string" || clashes.length === 0)
		return (
			<div
				className={cn(
					"flex items-center gap-2 rounded-md border border-border bg-muted p-2 text-xs text-muted-foreground",
					steady && "min-h-18",
					className,
				)}
			>
				{(clashes === "reading" || clashes === "saving") && (
					<>
						<Clock className="size-3.5 shrink-0 text-faint" aria-hidden />
						{clashes === "saving" ? "Saving…" : "Reading your calendars…"}
					</>
				)}
				{clashes === "failed" && (
					<>
						<TriangleAlert
							className="size-3.5 shrink-0 text-warning"
							aria-hidden
						/>
						<span className="min-w-0 flex-1">
							Couldn't check your calendars.
						</span>
						{onCheckAgain && (
							<Button
								variant="outline"
								onClick={onCheckAgain}
								className="min-h-11 text-foreground"
							>
								Try again
							</Button>
						)}
					</>
				)}
				{typeof clashes !== "string" && (
					<>
						<Check className="size-3.5 shrink-0 text-success" aria-hidden />
						Nothing else is booked over it.
					</>
				)}
			</div>
		);

	return (
		<div
			className={cn(
				"flex items-start gap-2 rounded-md border border-destructive/40 tint [--c:var(--fabric-bad)] p-2",
				steady && "min-h-18",
				className,
			)}
		>
			<TriangleAlert
				className="mt-0.5 size-4 shrink-0 text-destructive"
				aria-hidden
			/>
			<div className="min-w-0 flex-1">
				<p className="text-xs font-semibold">
					{clashes.length === 1
						? "This clashes with something you have already agreed to."
						: `This clashes with ${clashes.length} things you have already agreed to.`}
				</p>
				{steady ? (
					<p className="mt-1 truncate text-xs text-foreground">
						{clashes.map((clash) => clash.label).join(", ")}
					</p>
				) : (
					<ul className="mt-1 flex flex-col gap-0.5">
						{clashes.map((clash) => (
							<li key={clash.id} className="text-xs text-foreground">
								{clash.label}
							</li>
						))}
					</ul>
				)}
			</div>
		</div>
	);
}
