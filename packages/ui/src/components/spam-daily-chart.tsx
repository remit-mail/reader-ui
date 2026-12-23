import { cn } from "../lib/cn.js";

/** One day of verdicts: what reached the Spam threshold and what only warned. */
export interface SpamDay {
	date: string;
	moved: number;
	warned: number;
}

export interface SpamDailyChartProps {
	title: string;
	tone: "warning" | "danger";
	days: SpamDay[];
}

const TONES = {
	warning: { moved: "bg-warning", warned: "bg-warning/35" },
	danger: { moved: "bg-destructive", warned: "bg-destructive/35" },
};

/** The key to one verdict: its colour in the spam and in the phishing chart. */
export function SpamChartKey({ verdict }: { verdict: "moved" | "warned" }) {
	return (
		<span aria-hidden="true" className="flex gap-0.5">
			{Object.values(TONES).map((tone) => (
				<span
					key={tone[verdict]}
					className={cn("size-2 rounded-full", tone[verdict])}
				/>
			))}
		</span>
	);
}

export const spamDayDescription = (day: SpamDay): string =>
	`${day.date}: ${day.moved} moved, ${day.warned} warned`;

/**
 * One bar per day, moved stacked under warned. Each bar carries its own text
 * alternative.
 */
export function SpamDailyChart({ title, tone, days }: SpamDailyChartProps) {
	const peak = Math.max(1, ...days.map((day) => day.moved + day.warned));
	const colours = TONES[tone];
	const first = days[0];
	const last = days[days.length - 1];

	return (
		<figure className="min-w-0">
			<figcaption className="text-xs font-semibold text-foreground">
				{title}
			</figcaption>
			<ul className="mt-2 flex h-24 list-none items-end gap-px border-b border-border">
				{days.map((day) => (
					<li key={day.date} className="h-full min-w-0 flex-1">
						<span
							role="img"
							aria-label={spamDayDescription(day)}
							className="flex h-full flex-col justify-end"
						>
							<span
								className={cn("w-full rounded-t-md", colours.warned)}
								style={{ height: `${(day.warned / peak) * 100}%` }}
							/>
							<span
								className={cn("w-full", colours.moved)}
								style={{ height: `${(day.moved / peak) * 100}%` }}
							/>
						</span>
					</li>
				))}
			</ul>
			{first && last && (
				<div
					aria-hidden="true"
					className="mt-1 flex justify-between text-xs text-faint tabular-nums"
				>
					<span>{first.date}</span>
					<span>{last.date}</span>
				</div>
			)}
		</figure>
	);
}
