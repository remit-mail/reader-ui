import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn.js";

type Tone = "neutral" | "accent" | "positive" | "warning" | "danger";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
	tone?: Tone;
	/** Render as a small filled dot + label instead of a pill. */
	dot?: boolean;
}

const tones: Record<Tone, string> = {
	neutral: "bg-muted text-muted-foreground",
	// informational chips take the link colour
	accent: "tint [--c:var(--fabric-accent)]",
	positive: "bg-muted text-success",
	warning: "bg-muted text-warning",
	danger: "tint [--c:var(--fabric-bad)]",
};

const dotColors: Record<Tone, string> = {
	neutral: "bg-faint",
	accent: "bg-link",
	positive: "bg-success",
	warning: "bg-warning",
	danger: "bg-destructive",
};

export function Badge({
	tone = "neutral",
	dot,
	className,
	children,
	...props
}: BadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-2xs font-medium",
				tones[tone],
				className,
			)}
			{...props}
		>
			{dot && <span className={cn("size-1.5 rounded-full", dotColors[tone])} />}
			{children}
		</span>
	);
}
