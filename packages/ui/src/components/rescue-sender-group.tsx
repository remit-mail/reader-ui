import { useState } from "react";
import { ChevronDown, ChevronRight, ShieldCheck } from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	type RescueCandidate,
	RescueCandidateRow,
} from "./rescue-candidate-row.js";
import { Badge } from "./reui/badge.js";
import { SenderAvatar } from "./sender-avatar.js";
import { SenderTrustIndicator } from "./sender-trust-indicator.js";
import { Button } from "./ui/button.js";
import { Checkbox } from "./ui/checkbox.js";

/** Every suspected-safe message from one sender, as one reviewable unit. */
export interface RescueSenderGroup {
	/**
	 * Stable identity for the group: the lowercased sender address, falling back
	 * to the lowercased sender name when a message carries no address. Treat it
	 * as an opaque key — it is not guaranteed to be an email address.
	 */
	key: string;
	senderName: string;
	senderAddress: string;
	trustReason: string;
	trustSubReason: string;
	senderTrust?: RescueCandidate["senderTrust"];
	messages: RescueCandidate[];
}

/**
 * Collapse the candidate list into one entry per sender.
 *
 * Trust is a property of the sender, not of the individual message, so a flat
 * list makes the user answer the same question once per message — 342 messages
 * from a few dozen senders is a few dozen real decisions padded out into
 * hundreds of identical ones. Grouping restores the decision to its actual
 * granularity.
 *
 * Groups are ordered by message count descending, so the senders that account
 * for most of the queue are settled first; ties keep the order the messages
 * arrived in.
 */
export const groupRescueCandidatesBySender = (
	candidates: RescueCandidate[],
): RescueSenderGroup[] => {
	const groups = new Map<string, RescueSenderGroup>();
	const order: string[] = [];

	for (const candidate of candidates) {
		const key = (candidate.senderAddress || candidate.senderName).toLowerCase();
		const existing = groups.get(key);
		if (existing) {
			existing.messages.push(candidate);
			continue;
		}
		groups.set(key, {
			key,
			senderName: candidate.senderName,
			senderAddress: candidate.senderAddress,
			trustReason: candidate.trustReason,
			trustSubReason: candidate.trustSubReason,
			senderTrust: candidate.senderTrust,
			messages: [candidate],
		});
		order.push(key);
	}

	return order
		.map((key) => groups.get(key) as RescueSenderGroup)
		.sort((a, b) => b.messages.length - a.messages.length);
};

export type GroupSelectionState = "none" | "some" | "all";

export const senderGroupSelectionState = (
	group: RescueSenderGroup,
	selected: Set<string>,
): GroupSelectionState => {
	const count = group.messages.filter((m) => selected.has(m.id)).length;
	if (count === 0) return "none";
	if (count === group.messages.length) return "all";
	return "some";
};

export interface RescueSenderGroupRowProps {
	group: RescueSenderGroup;
	selected: Set<string>;
	/** Select or deselect every message from this sender at once. */
	onToggleGroup: (group: RescueSenderGroup, nextSelected: boolean) => void;
	onToggleMessage: (id: string) => void;
}

const plural = (n: number): string => (n === 1 ? "message" : "messages");

/**
 * One sender in the Rescue-from-Spam review list: a single decision covering
 * every message that sender has sitting in Spam. The individual messages stay
 * available behind a disclosure for the cases where a sender is trusted but one
 * particular message is not.
 */
export function RescueSenderGroupRow({
	group,
	selected,
	onToggleGroup,
	onToggleMessage,
}: RescueSenderGroupRowProps) {
	const [expanded, setExpanded] = useState(false);
	const state = senderGroupSelectionState(group, selected);
	const count = group.messages.length;
	const Chevron = expanded ? ChevronDown : ChevronRight;

	return (
		<div className={cn(state !== "none" ? "bg-success/10" : "bg-card")}>
			<div className="flex w-full items-start gap-3 px-3 py-2.5">
				<Checkbox
					className="mt-0.5"
					checked={state === "all"}
					indeterminate={state === "some"}
					onCheckedChange={() => onToggleGroup(group, state !== "all")}
					aria-label={`${state === "all" ? "Deselect" : "Select"} all ${count} ${plural(count)} from ${group.senderName}`}
				/>

				<SenderAvatar name={group.senderName} />

				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-x-1.5">
						<span className="truncate text-dense font-medium text-foreground">
							{group.senderName}
						</span>
						{group.senderTrust && (
							<SenderTrustIndicator senderTrust={group.senderTrust} size="sm" />
						)}
						<span className="truncate text-xs text-faint">
							{group.senderAddress}
						</span>
					</div>
					<div className="mt-1.5 flex flex-wrap items-center gap-1.5">
						<Badge variant="success-light">
							<ShieldCheck className="size-3" aria-hidden />
							{group.trustReason}
						</Badge>
						<span className="text-xs text-faint">{group.trustSubReason}</span>
					</div>
				</div>

				<Button
					variant="ghost"
					size="xs"
					onClick={() => setExpanded((v) => !v)}
					aria-expanded={expanded}
					className="text-muted-foreground aria-expanded:not-hover:bg-transparent aria-expanded:not-hover:text-muted-foreground"
				>
					{`${count} ${plural(count)}`}
					<Chevron className="size-3.5" aria-hidden />
				</Button>
			</div>

			{expanded && (
				<div className="divide-y divide-border border-t border-border">
					{group.messages.map((candidate) => (
						<RescueCandidateRow
							key={candidate.id}
							candidate={candidate}
							selected={selected.has(candidate.id)}
							onToggle={() => onToggleMessage(candidate.id)}
							hideSender
						/>
					))}
				</div>
			)}
		</div>
	);
}
