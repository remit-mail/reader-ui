import {
	CircleAlert,
	CircleCheckBig,
	Clock,
	LoaderCircle,
	TriangleAlert,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import { Badge, type BadgeProps } from "./reui/badge.js";

/**
 * The non-draft outbox states a row can show (drafts live in a separate view).
 * `unfiled` went out but has no copy in Sent. `unconfirmed` is a message remit
 * can't account for: it may or may not have gone out.
 */
export type OutboxStatus =
	| "queued"
	| "sending"
	| "sent"
	| "unfiled"
	| "unconfirmed"
	| "failed"
	| "blocked";

interface StatusConfig {
	icon: typeof Clock;
	label: string;
	variant: BadgeProps["variant"];
	spin?: boolean;
}

export const outboxStatusConfig: Record<OutboxStatus, StatusConfig> = {
	queued: { icon: Clock, label: "Queued", variant: "warning-light" },
	sending: {
		icon: LoaderCircle,
		label: "Sending…",
		variant: "info-light",
		spin: true,
	},
	sent: { icon: CircleCheckBig, label: "Sent", variant: "success-light" },
	unfiled: {
		icon: TriangleAlert,
		label: "Sent, not filed",
		variant: "warning-light",
	},
	unconfirmed: {
		icon: TriangleAlert,
		label: "May have been sent",
		variant: "warning-light",
	},
	failed: { icon: CircleAlert, label: "Failed", variant: "destructive-light" },
	blocked: { icon: TriangleAlert, label: "Blocked", variant: "warning-light" },
};

export interface OutboxStatusBadgeProps {
	status: OutboxStatus;
	className?: string;
}

/** Status-tinted icon + label for an outbox message row. */
export function OutboxStatusBadge({
	status,
	className,
}: OutboxStatusBadgeProps) {
	const config = outboxStatusConfig[status];
	const Icon = config.icon;
	return (
		<Badge variant={config.variant} className={className}>
			<Icon className={cn(config.spin && "animate-spin")} />
			{config.label}
		</Badge>
	);
}
