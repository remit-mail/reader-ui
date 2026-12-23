import { Check, Clock, Minus, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import type { RsvpState } from "./calendar-types.js";

const rsvpLabels: Record<RsvpState, string> = {
	accepted: "Coming",
	tentative: "Maybe",
	declined: "Not coming",
	noReply: "No reply",
};

const rsvpTone: Record<RsvpState, string> = {
	accepted: "text-success",
	tentative: "text-warning",
	declined: "text-destructive",
	noReply: "text-faint",
};

const rsvpIcons: Record<RsvpState, typeof Check> = {
	accepted: Check,
	tentative: Clock,
	declined: X,
	noReply: Minus,
};

export interface RsvpBadgeProps {
	rsvp: RsvpState;
	className?: string;
}

/** The reply, in words and a mark — never colour alone. */
export function RsvpBadge({ rsvp, className }: RsvpBadgeProps) {
	const Icon = rsvpIcons[rsvp];
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 text-xs font-medium",
				rsvpTone[rsvp],
				className,
			)}
		>
			<Icon className="size-3" />
			{rsvpLabels[rsvp]}
		</span>
	);
}
