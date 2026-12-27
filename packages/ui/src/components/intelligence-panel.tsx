import { type ReactNode, useState } from "react";
import {
	categoryLabels,
	categoryVariant,
	type ThreadCategory,
} from "../category-presentation.js";
import {
	BadgeCheck,
	BellOff,
	Code,
	MailCheck,
	ShieldX,
	Sparkles,
	Star,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	IntelligenceCalendar,
	type IntelligenceCalendarActions,
	type IntelligenceCalendarData,
} from "./intelligence-calendar.js";
import { Placement, type PlacementIntel } from "./intelligence-placement.js";
import { IntelligenceSection } from "./intelligence-section.js";
import { Badge, type BadgeProps } from "./reui/badge.js";
import { SenderAvatar } from "./sender-avatar.js";
import { Button } from "./ui/button.js";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs.js";

/* ------------------------------------------------------------------ */
/* The fourth pane: mail intelligence. Driven by real backend signals */
/* (Address engagement counters, DKIM-mismatch category heuristics)  */
/* with reserved slots for local-LLM and Bedrock                      */
/* features. Silent when there is nothing to say.                     */
/* ------------------------------------------------------------------ */

export type SenderTrustLevel = "unknown" | "wellknown" | "vip";

export interface SenderIntel {
	name: string;
	email: string;
	trust: SenderTrustLevel;
	/** Human label, e.g. "Jan 2025" or "today". */
	firstSeenLabel: string;
	/**
	 * Engagement counters. Optional: when the API does not expose them, omit
	 * both and the engagement clause is suppressed rather than rendering a
	 * misleading "0 received · you've never replied" next to an earned trust
	 * badge. Render the clause only when `inboundCount` is provided.
	 */
	inboundCount?: number;
	replyCount?: number;
	/**
	 * True when the sender address is missing or unparseable (no valid domain).
	 * Drives a red "couldn't verify the address" badge instead of the quiet grey
	 * "Unknown sender".
	 */
	addressUnverified?: boolean;
}

export interface SenderFlagsIntel {
	vip?: boolean;
	muted?: boolean;
	/**
	 * True once the sender is blocked — via a spam report on some message from
	 * them, or a manual block in Settings → Senders, which is the only durable
	 * manage-and-undo surface for it now that this panel has no `Block` action
	 * of its own. Not used to decide the quick-actions pair below: it's a
	 * sender-wide flag, and a manual block with no report on THIS message would
	 * make "You reported this sender" false (issue #648 review). The pair and
	 * that line key off `actions.onNotSpam`/`onReportSpam` instead, which the
	 * host derives from this specific message's `Message.spamReport`.
	 */
	blocked?: boolean;
}

export interface IntelligenceData {
	sender: SenderIntel;
	category: { value: ThreadCategory; overridden?: boolean };
	flags?: SenderFlagsIntel;
	/** Where Remit placed this message and why. Absent when Remit recorded no verdict. */
	placement?: PlacementIntel;
	spamAction: SpamQuickAction;
}

/** Which spam control the message offers: undo its spam report, move it out of Junk, or report it. */
export type SpamQuickAction = "undoSpamReport" | "notSpam" | "reportSpam";

export interface IntelligenceQuickActions {
	onToggleVip?: () => void;
	onToggleMute?: () => void;
	onReclassify?: () => void;
	/** "Not spam": wired only when `spamAction` is not "reportSpam". */
	onNotSpam?: () => void;
	/**
	 * "Report spam": move the message into Junk and block the sender (the
	 * inverse of "Not spam", issue #648). Wired only when the message has not
	 * been reported yet. Replaces the former separate `Block` and `Mark spam`
	 * actions with one contextual control.
	 */
	onReportSpam?: () => void;
	trusted?: boolean;
	/** Wired where the email has no menu of its own, as is the one below. */
	onToggleTrusted?: () => void;
	/** The source shows instead of the email. */
	raw?: boolean;
	onToggleRaw?: () => void;
}

/**
 * The two halves of the panel. Sender is what this message is; Calendar is what
 * it would cost. They are tabs rather than one long column because the second
 * half only matters while a decision about time is open, and because a
 * message about time still has a sender.
 */
export type IntelligenceTabId = "sender" | "calendar";

const tabOptions: { value: IntelligenceTabId; label: string }[] = [
	{ value: "sender", label: "Sender" },
	{ value: "calendar", label: "Calendar" },
];

/**
 * The calendar tab's data and its callbacks, which arrive together or not at
 * all: a tab whose buttons cannot be serviced is a row of dead controls, so a
 * host with no calendar wiring gets no tab strip.
 */
export interface IntelligenceCalendarSurface {
	data: IntelligenceCalendarData;
	actions: IntelligenceCalendarActions;
	/** The event the day list shows as selected; empty when none is. */
	selectedEventId?: string;
}

export interface IntelligencePanelProps {
	data: IntelligenceData;
	/** Quick-action callbacks. When omitted the buttons are visual-only. */
	actions?: IntelligenceQuickActions;
	className?: string;
	/**
	 * True while a "Report spam" press is in flight. There is no optimistic
	 * update for this action (issue #648: the client can't predict whether a
	 * report against a message already in Junk is a no-op), so without this
	 * the button gives no visible response at all until the request lands — a
	 * dead button is the worst outcome. Swaps the label to "Reporting…" AND
	 * disables the button: the server dedupes message ids only within a
	 * single request, so a second press mid-flight fires a second, concurrent
	 * request rather than joining the first (issue #648 review — for "Not
	 * spam" this races the restore move and can surface a spurious
	 * "try again in a moment" for an undo that already succeeded).
	 */
	reportSpamPending?: boolean;
	/** True while a "Not spam" (undo) press is in flight. Same treatment as `reportSpamPending`. */
	notSpamPending?: boolean;
	/** The calendar half. Omit it and the panel is the Sender stack alone. */
	calendar?: IntelligenceCalendarSurface;
	/** The tab showing. Omit to let the panel hold the choice itself. */
	tab?: IntelligenceTabId;
	onTabChange?: (tab: IntelligenceTabId) => void;
	/** The Spam check section, under Sender. */
	spamCheck?: ReactNode;
}

const trustLabel: Record<
	SenderTrustLevel,
	{ label: string; variant: BadgeProps["variant"] }
> = {
	unknown: { label: "Unknown sender", variant: "secondary" },
	wellknown: { label: "Known sender", variant: "success-light" },
	vip: { label: "VIP", variant: "info-light" },
};

function SenderCard({ sender }: { sender: SenderIntel }) {
	const trust = trustLabel[sender.trust];
	// Engagement clause renders only when counters are present. When the API
	// does not expose inboundCount/replyCount we show first-seen alone rather
	// than a misleading "0 received · you've never replied".
	const engagement =
		sender.inboundCount == null
			? null
			: (sender.replyCount ?? 0) > 0
				? `${sender.inboundCount} received · you replied ${sender.replyCount}×`
				: `${sender.inboundCount} received · you've never replied`;
	return (
		<div>
			<div className="flex items-center gap-3">
				<SenderAvatar name={sender.name} />
				<div className="min-w-0">
					<div className="truncate text-dense font-semibold text-foreground">
						{sender.name}
					</div>
					<div className="truncate text-xs text-faint">{sender.email}</div>
				</div>
			</div>
			<div className="mt-2 flex items-center gap-2">
				{sender.addressUnverified ? (
					<Badge variant="destructive-light">
						Address couldn't be verified
					</Badge>
				) : (
					<Badge variant={trust.variant}>{trust.label}</Badge>
				)}
			</div>
			<p className="mt-2 text-xs text-muted-foreground">
				First seen {sender.firstSeenLabel}
				{engagement ? ` · ${engagement}` : ""}
			</p>
		</div>
	);
}

function QuickAction({
	icon,
	label,
	active,
	danger,
	onClick,
	pending,
}: {
	icon: ReactNode;
	label: string;
	active?: boolean;
	danger?: boolean;
	onClick?: () => void;
	/** Disable the button without hiding it — a request for this action is already in flight. */
	pending?: boolean;
}) {
	// No handler means the action cannot be serviced yet (the sender's address
	// record has not resolved). Render it visibly unavailable rather than as a
	// live button that swallows the click. `pending` disables it for the same
	// reason once a press is in flight.
	const disabled = onClick === undefined || pending === true;
	return (
		<Button
			variant={danger && !active ? "destructive" : "outline"}
			size="sm"
			onClick={onClick}
			disabled={disabled}
			className={cn(
				"max-md:min-h-11",
				active && "border-link tint [--c:var(--fabric-accent)]",
			)}
		>
			{icon}
			{label}
		</Button>
	);
}

export function IntelligencePanel({
	data,
	actions,
	className,
	reportSpamPending = false,
	notSpamPending = false,
	calendar,
	tab,
	onTabChange,
	spamCheck,
}: IntelligencePanelProps) {
	const { sender, category, flags = {}, placement, spamAction } = data;
	const notSpamPendingLabel =
		spamAction === "undoSpamReport" ? "Undoing…" : "Moving…";
	const [ownTab, setOwnTab] = useState<IntelligenceTabId>("sender");
	const activeTab = tab ?? ownTab;
	const calendarTab =
		calendar !== undefined && activeTab === "calendar" ? calendar : undefined;

	return (
		<div className={cn("flex h-full flex-col overflow-y-auto", className)}>
			{calendar && (
				<div className="flex shrink-0 px-6 pb-2">
					<Tabs
						value={activeTab}
						onValueChange={(next) => {
							if (tab === undefined) setOwnTab(next);
							onTabChange?.(next);
						}}
					>
						<TabsList aria-label="What this panel is showing">
							{tabOptions.map((option) => (
								<TabsTrigger key={option.value} value={option.value}>
									{option.label}
								</TabsTrigger>
							))}
						</TabsList>
					</Tabs>
				</div>
			)}

			{calendarTab && (
				<IntelligenceCalendar
					data={calendarTab.data}
					actions={calendarTab.actions}
					selectedEventId={calendarTab.selectedEventId}
				/>
			)}

			{calendarTab === undefined && (
				<>
					<IntelligenceSection label="Sender">
						<SenderCard sender={sender} />
					</IntelligenceSection>

					{spamCheck}

					<IntelligenceSection label="Category">
						<div className="flex items-center gap-2">
							<Badge variant={categoryVariant[category.value]}>
								{categoryLabels[category.value]}
							</Badge>
							{category.overridden && (
								<span className="text-xs text-faint">your override</span>
							)}
							<Button
								variant="link"
								size="xs"
								className="ml-auto px-0"
								disabled={!actions?.onReclassify}
								onClick={actions?.onReclassify}
							>
								reclassify
							</Button>
						</div>
					</IntelligenceSection>

					{placement && (
						<IntelligenceSection label="Placement">
							<Placement placement={placement} />
						</IntelligenceSection>
					)}

					<IntelligenceSection label="Quick actions">
						<div className="flex flex-wrap gap-1.5">
							<QuickAction
								icon={<Star className="size-3.5" />}
								label="VIP"
								active={flags.vip}
								onClick={actions?.onToggleVip}
							/>
							<QuickAction
								icon={<BellOff className="size-3.5" />}
								label="Mute"
								active={flags.muted}
								onClick={actions?.onToggleMute}
							/>
							{actions?.onNotSpam && (
								<QuickAction
									icon={<MailCheck className="size-3.5" />}
									label={notSpamPending ? notSpamPendingLabel : "Not spam"}
									active
									onClick={actions.onNotSpam}
									pending={notSpamPending}
								/>
							)}
							{actions?.onReportSpam && (
								<QuickAction
									icon={<ShieldX className="size-3.5" />}
									label={reportSpamPending ? "Reporting…" : "Report spam"}
									danger
									onClick={actions.onReportSpam}
									pending={reportSpamPending}
								/>
							)}
							{actions?.onToggleTrusted && (
								<QuickAction
									icon={<BadgeCheck className="size-3.5" />}
									label={
										actions.trusted
											? "Stop trusting this sender"
											: "Trust this sender"
									}
									active={actions.trusted}
									onClick={actions.onToggleTrusted}
								/>
							)}
							{actions?.onToggleRaw && (
								<QuickAction
									icon={<Code className="size-3.5" />}
									label={actions.raw ? "Show formatted" : "Show raw email"}
									onClick={actions.onToggleRaw}
								/>
							)}
						</div>
						{actions?.onNotSpam && spamAction === "undoSpamReport" && (
							<p className="mt-1.5 text-xs text-faint">
								You reported this message as spam
							</p>
						)}
					</IntelligenceSection>

					<IntelligenceSection
						label="Coming soon"
						className="border-b-0 opacity-70 max-md:hidden"
					>
						<div className="space-y-2">
							<div className="flex items-start gap-2 rounded-md border border-dashed border-border p-2">
								<Sparkles className="mt-0.5 size-3.5 shrink-0 text-faint" />
								<div>
									<div className="text-xs font-medium text-muted-foreground">
										Suggested actions
									</div>
									<div className="text-xs text-faint">
										"Create a filter for messages like this" — on-device model
									</div>
								</div>
							</div>
							<div className="flex items-start gap-2 rounded-md border border-dashed border-border p-2">
								<Sparkles className="mt-0.5 size-3.5 shrink-0 text-faint" />
								<div>
									<div className="text-xs font-medium text-muted-foreground">
										Thread summary
									</div>
									<div className="text-xs text-faint">
										One-paragraph digest — Bedrock
									</div>
								</div>
							</div>
						</div>
					</IntelligenceSection>
				</>
			)}
		</div>
	);
}
