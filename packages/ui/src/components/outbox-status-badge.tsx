import { CircleAlert, CircleCheckBig, TriangleAlert } from "../icons.js";
import { Badge, type BadgeProps } from "./reui/badge.js";

/**
 * What the app says about a mail after Send. `sentNotFiled` went out but has no copy
 * in Sent. `mayHaveBeenSent` is a mail remit can't account for.
 */
export type OutboxWord =
	| "sent"
	| "notSent"
	| "mayHaveBeenSent"
	| "sentNotFiled";

export const outboxWords: Record<
	OutboxWord,
	{ icon: typeof CircleAlert; label: string; variant: BadgeProps["variant"] }
> = {
	sent: { icon: CircleCheckBig, label: "Sent", variant: "success-light" },
	notSent: {
		icon: CircleAlert,
		label: "Not sent",
		variant: "destructive-light",
	},
	mayHaveBeenSent: {
		icon: TriangleAlert,
		label: "May have been sent",
		variant: "warning-light",
	},
	sentNotFiled: {
		icon: CircleCheckBig,
		label: "Sent, not filed",
		variant: "success-light",
	},
};

/** The word of a mail in the Outbox, in its row and in the opened mail. */
export function OutboxStatusBadge({ word }: { word: OutboxWord }) {
	const { icon: Icon, label, variant } = outboxWords[word];
	return (
		<Badge variant={variant}>
			<Icon aria-hidden="true" />
			{label}
		</Badge>
	);
}
