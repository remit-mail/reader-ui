import {
	messageOperationsDescribeMessageOptions,
	userSettingsOperationsGetUserSettingsOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapMessageSpamVerdict,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	CATEGORY_PRESENTATION,
	categoryLabels,
	cn,
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	IntelligencePanel,
	type IntelligenceQuickActions,
	SidePanel,
	Skeleton,
	type SpamQuickAction,
	SpamVerdictPanel,
	type ThreadCategory,
} from "@remit/ui";
import { Sparkles } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useJunkMailbox } from "../../hooks/useArchiveMailbox";
import { useFilterList } from "../../hooks/useFilters";
import { useIntelligenceCalendar } from "../../hooks/useIntelligenceCalendar";
import { useIntelligenceData } from "../../hooks/useIntelligenceData";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import {
	useOnConversation,
	useWaitingFiling,
} from "../../hooks/useOnConversation";
import { useReportSpam } from "../../hooks/useReportSpam";
import { useToggleTrusted } from "../../hooks/useToggleTrusted";
import { useUpdateAddressFlags } from "../../hooks/useUpdateAddressFlags";
import { toggleRawEmail, useRawEmails } from "../../lib/raw-emails";
import { isRescueCandidate } from "../../lib/rescue-candidates";
import { recordRescueSentToJunk } from "../../lib/rescue-telemetry";
import { remitSpamLabel, unknownReasonReportHref } from "../../lib/spam";
import { useTelemetry } from "../../lib/telemetry-context";
import type { OpenThreadTarget } from "../../routing";
import { SpamVerdictLink } from "../../routing/spam-link";
import type { ReplyWithText } from "../compose/reply-with-times";

export interface IntelligencePaneProps {
	/**
	 * The currently selected thread row. When present, the real
	 * `IntelligencePanel` renders with wired data; when absent the pane shows
	 * the empty-state placeholder.
	 */
	thread?: RemitImapThreadMessageResponse;
	/** Account that owns the open message; scopes mailbox-list cache invalidation after a spam-report mutation. */
	accountId?: string;
	/**
	 * Called once a "Report spam" / "Not spam" press succeeds, with the acted-on
	 * message id. The host's own `handleDeselectIfRemoved` (already wired into
	 * `useMoveMessages`/`useDeleteMessages` for the same reason) belongs here
	 * too: the panel's `thread` prop is a list-derived snapshot the host stops
	 * refreshing once the row leaves the list it's watching, so without this a
	 * reported message keeps rendering "Report spam" here forever, even while
	 * the reading pane's own per-thread query — a different cache — already
	 * shows "Reported as spam · Undo" (issue #648 review). Fires on every
	 * success, no-op included: neither endpoint says whether the message
	 * actually left the list, so a no-op report/undo also deselects even
	 * though the row never moved. That is a real, accepted trade — an
	 * occasional unneeded pane-close — not a bug; see `useReportSpam`.
	 */
	onAfterOptimisticRemove?: (messageIds: string[]) => void;
	onReplyWithText?: ReplyWithText;
	onOpenThread?: (target: OpenThreadTarget) => void;
	/** Closes the details, for a press whose result is on the page under them. */
	onClose: () => void;
}

/**
 * Category-override values accepted by the `AddressFlags.category` override
 * (PATCH /addresses/{id}), in the kit's chip-row order and named with the kit's
 * words. `uncategorized` is left out: it names the classifier not having reached
 * a message yet, which is not something a reader chooses for a sender.
 */
type CategoryOverride = Exclude<ThreadCategory, "uncategorized">;

const isCategoryOverride = (
	category: ThreadCategory,
): category is CategoryOverride => category !== "uncategorized";

const CATEGORY_OVERRIDES: readonly CategoryOverride[] =
	CATEGORY_PRESENTATION.map((entry) => entry.category).filter(
		isCategoryOverride,
	);

/**
 * Decide which spam quick-action to offer for the current message.
 *
 * A message that carries a spam report offers the undo (issue #648). An
 * unreported message in Junk offers "Not spam", which moves the thread's Junk
 * messages out and trusts the sender (reader#1553). Everything else offers
 * "Report spam".
 */
export const resolveSpamAction = (
	thread: { spamReport?: unknown },
	inJunk: boolean,
): SpamQuickAction => {
	if (thread.spamReport) return "undoSpamReport";
	if (inJunk) return "notSpam";
	return "reportSpam";
};

function IntelligenceSkeleton() {
	return (
		<div className="flex-1 space-y-4 px-6">
			<div className="space-y-2">
				<Skeleton className="h-2.5 w-1/4" />
				<div className="flex gap-3">
					<Skeleton className="size-10 shrink-0 rounded-full" />
					<div className="flex-1 space-y-1.5">
						<Skeleton className="h-3 w-3/4" />
						<Skeleton className="h-2.5 w-1/2" />
					</div>
				</div>
			</div>
			<div className="space-y-2">
				<Skeleton className="h-2.5 w-1/4" />
				<Skeleton className="h-8" />
			</div>
			<div className="space-y-2">
				<Skeleton className="h-2.5 w-1/4" />
				<div className="flex gap-1.5 flex-wrap">
					{Array.from({ length: 5 }).map((_, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
						<Skeleton key={i} className="h-6 w-16" />
					))}
				</div>
			</div>
		</div>
	);
}

/**
 * Reclassify picker: a panel listing the category-override options. On
 * selection it PATCHes `AddressFlags.category` for the sender.
 *
 * A sender that already carries an override also gets the way back out. The
 * override is an enum with no false-equivalent member, so removal is not a
 * value to send — it is `clearFlags: ["category"]`, the contract's removal
 * form for every flag (#615).
 */
function ReclassifyDialog({
	isOpen,
	current,
	hasOverride,
	onSelect,
	onClear,
	onCancel,
}: {
	isOpen: boolean;
	current: string;
	hasOverride: boolean;
	onSelect: (category: CategoryOverride) => void;
	onClear: () => void;
	onCancel: () => void;
}) {
	return (
		<SidePanel
			open={isOpen}
			onClose={onCancel}
			title="Reclassify this sender"
			description="Set a category override for future messages from this sender."
			phone="sheet"
		>
			<div className="flex flex-col gap-1">
				{CATEGORY_OVERRIDES.map((cat) => (
					<Button
						variant="ghost"
						key={cat}
						onClick={() => onSelect(cat)}
						className={cn(
							"h-11 justify-between px-3",
							cat === current ? "font-semibold text-primary" : "font-normal",
						)}
					>
						{categoryLabels[cat]}
						{cat === current && (
							<span className="text-xs text-faint">current</span>
						)}
					</Button>
				))}
				{hasOverride && (
					<Button
						variant="ghost"
						onClick={onClear}
						className="mt-1 h-auto min-h-11 justify-start px-3 text-left font-normal whitespace-normal"
					>
						Remove override — classify automatically again
					</Button>
				)}
			</div>
			<Button variant="secondary" className="self-start" onClick={onCancel}>
				Cancel
			</Button>
		</SidePanel>
	);
}

/**
 * The Spam check section: the verdict the message carries, or the
 * one a Check again just returned, against the thresholds in effect.
 */
function SpamCheckSection({
	thread,
	accountId,
	onNotSpam,
}: {
	thread: RemitImapThreadMessageResponse;
	accountId: string | undefined;
	onNotSpam: () => void;
}) {
	const verdict = thread.spamVerdict;
	if (verdict.state === "NotChecked") return null;
	return (
		<SpamVerdictSection
			thread={thread}
			verdict={verdict}
			accountId={accountId}
			onNotSpam={onNotSpam}
		/>
	);
}

function SpamVerdictSection({
	thread,
	verdict,
	accountId,
	onNotSpam,
}: {
	thread: RemitImapThreadMessageResponse;
	verdict: Exclude<RemitImapMessageSpamVerdict, { state: "NotChecked" }>;
	accountId: string | undefined;
	onNotSpam: () => void;
}) {
	const settings = useQuery({
		...userSettingsOperationsGetUserSettingsOptions(),
	});
	const filterId =
		verdict.state === "ScreenedOut" && verdict.screen.rule === "Filter"
			? verdict.screen.filterId
			: undefined;
	const { filters } = useFilterList(filterId ? accountId : undefined);
	if (!settings.data) return null;
	const { spam } = settings.data;
	const kind = verdict.state === "Checked" ? verdict.kind : "Spam";
	return (
		<SpamVerdictPanel
			verdict={verdict}
			label={remitSpamLabel(thread.labels)}
			thresholds={spam.thresholds}
			placement={
				kind === "Phishing" ? spam.phishingPlacement : spam.spamPlacement
			}
			filterName={filters.find((filter) => filter.filterId === filterId)?.name}
			linkComponent={SpamVerdictLink}
			reportIssueHref={unknownReasonReportHref}
			onNotSpam={onNotSpam}
		/>
	);
}

/**
 * Two rare actions on one email. On desktop they are in the email's own menu;
 * without that menu they are here.
 */
function useRareEmailActions(
	messageId: string,
	onClose: () => void,
): Pick<
	IntelligenceQuickActions,
	"trusted" | "onToggleTrusted" | "raw" | "onToggleRaw"
> {
	const isDesktop = useIsDesktop();
	const raw = useRawEmails().has(messageId);
	const { data } = useQuery({
		...messageOperationsDescribeMessageOptions({ path: { messageId } }),
		enabled: !isDesktop,
	});
	const { toggleTrusted } = useToggleTrusted({ messageId });
	if (isDesktop) return {};
	const sender = data?.envelope.from[0];
	const trusted = sender?.flags?.trusted?.value === true;
	return {
		trusted,
		onToggleTrusted: sender
			? () => toggleTrusted(sender.addressId, trusted)
			: undefined,
		raw,
		onToggleRaw: () => {
			toggleRawEmail(messageId);
			onClose();
		},
	};
}

interface WiredPanelProps {
	thread: RemitImapThreadMessageResponse;
	accountId?: string;
	onAfterOptimisticRemove?: (messageIds: string[]) => void;
	onReplyWithText?: ReplyWithText;
	onOpenThread?: (target: OpenThreadTarget) => void;
	/** Closes the details, for a press whose result is on the page under them. */
	onClose: () => void;
}

/**
 * Inner panel that resolves intelligence data and wires quick-action mutations.
 */
function WiredPanel({
	thread,
	accountId,
	onAfterOptimisticRemove,
	onReplyWithText,
	onOpenThread,
	onClose,
}: WiredPanelProps) {
	const rareActions = useRareEmailActions(thread.messageId, onClose);
	const { data: threadData, address, addressId } = useIntelligenceData(thread);
	const { junkMailboxId } = useJunkMailbox(accountId);
	const calendar = useIntelligenceCalendar(
		thread,
		onReplyWithText,
		onOpenThread,
	);
	const [reclassifyOpen, setReclassifyOpen] = useState(false);
	const senderEmail = thread.fromEmail ?? undefined;

	const { updateFlags, clearFlags } = useUpdateAddressFlags({
		addressId,
		senderEmail,
	});

	const onConversation = useOnConversation();
	const waiting = useWaitingFiling(thread.threadId);
	const { reportSpam, notSpam, moveOutOfSpam, isReporting, isRestoring } =
		useReportSpam({
			mailboxId: thread.mailboxId,
			threadId: thread.threadId,
			onAfterOptimisticRemove,
		});
	const telemetry = useTelemetry();
	const spamAction = resolveSpamAction(
		thread,
		junkMailboxId !== undefined && thread.mailboxId === junkMailboxId,
	);
	const data = useMemo(
		() => (threadData ? { ...threadData, spamAction } : null),
		[threadData, spamAction],
	);

	const handleNotSpam = useCallback(() => {
		if (spamAction === "undoSpamReport") {
			notSpam([thread.messageId]);
			return;
		}
		void onConversation(
			thread,
			"notSpam",
			"Couldn't move this conversation out of Spam",
			(messages) => {
				const ids = new Set([thread.messageId]);
				for (const message of messages) {
					if (message.mailboxId === junkMailboxId) ids.add(message.messageId);
				}
				moveOutOfSpam([...ids]);
			},
		);
	}, [
		notSpam,
		moveOutOfSpam,
		onConversation,
		spamAction,
		thread,
		junkMailboxId,
	]);

	const handleReportSpam = useCallback(() => {
		recordRescueSentToJunk(telemetry, {
			count: 1,
			senderTrust: thread.senderTrust,
			wasRescuable: isRescueCandidate(thread),
		});
		reportSpam([thread.messageId]);
	}, [reportSpam, thread, telemetry]);

	const handleToggleVip = useCallback(() => {
		const next = !(data?.flags?.vip === true);
		updateFlags({ vip: { value: next } });
	}, [data?.flags?.vip, updateFlags]);

	const handleToggleMute = useCallback(() => {
		const next = !(data?.flags?.muted === true);
		updateFlags({ muted: { value: next } });
	}, [data?.flags?.muted, updateFlags]);

	const handleReclassifySelect = useCallback(
		(category: CategoryOverride) => {
			setReclassifyOpen(false);
			updateFlags({ category: { value: category } });
		},
		[updateFlags],
	);

	const handleReclassifyClear = useCallback(() => {
		setReclassifyOpen(false);
		clearFlags(["category"]);
	}, [clearFlags]);

	// Every per-sender flag toggle PATCHes the sender's address row, so none of
	// them can be serviced until that row resolves. Leave them unwired until it
	// does: the panel renders an unwired quick action as disabled, so the flow is
	// never reachable in a state where a click can only fail (issue #51).
	const canUpdateFlags = addressId !== undefined;
	const actions: IntelligenceQuickActions = {
		...rareActions,
		onToggleVip: canUpdateFlags ? handleToggleVip : undefined,
		onToggleMute: canUpdateFlags ? handleToggleMute : undefined,
		onReclassify: canUpdateFlags ? () => setReclassifyOpen(true) : undefined,
		onNotSpam: spamAction === "reportSpam" ? undefined : handleNotSpam,
		onReportSpam: spamAction === "reportSpam" ? handleReportSpam : undefined,
	};

	if (!data) {
		return <IntelligenceSkeleton />;
	}

	return (
		<>
			<IntelligencePanel
				data={data}
				calendar={calendar.surface}
				tab={calendar.tab}
				onTabChange={calendar.onTabChange}
				actions={actions}
				reportSpamPending={isReporting}
				notSpamPending={isRestoring || waiting !== undefined}
				spamCheck={
					<SpamCheckSection
						thread={thread}
						accountId={accountId}
						onNotSpam={handleNotSpam}
					/>
				}
			/>
			<ReclassifyDialog
				isOpen={reclassifyOpen}
				current={data.category.value}
				hasOverride={address?.flags?.category?.value != null}
				onSelect={handleReclassifySelect}
				onClear={handleReclassifyClear}
				onCancel={() => setReclassifyOpen(false)}
			/>
		</>
	);
}

/**
 * What the intelligence panel shows. The sender, trust, authenticity and
 * category come from the thread row, which the list already loaded; the address
 * flags and the first-seen date are read with `useIntelligenceData`.
 */
export const IntelligencePane = ({
	thread,
	...panel
}: IntelligencePaneProps) => {
	if (!thread) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<Sparkles />
					</EmptyMedia>
					<EmptyDescription>
						Sender trust and authenticity will appear here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return <WiredPanel thread={thread} {...panel} />;
};
