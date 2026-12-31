import { messageOperationsDescribeMessageOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapDescribeMessageResponse,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { ThreadMessageData } from "@remit/ui";
import {
	AddressList,
	Button,
	CollapsedMessage,
	cn,
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
	ExpandedMessage,
	FailureAlert,
	MessageListOffline,
	Skeleton,
} from "@remit/ui";
import { BadgeCheck, EllipsisVertical, Paperclip, Star } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { useNoConnection } from "../../hooks/useNoConnection";
import { toDisplayCategory } from "../../lib/display-category";
import { whyItFailed } from "../../lib/error-classifier";
import { formatDatePreset, formatEmailDateTime } from "../../lib/format";
import { useMailContext } from "../../lib/mail-context";
import {
	isMessageGoneFromServerError,
	isMessageNotFoundError,
} from "../ui/error-banners";
import { AutoMovedIndicator } from "./AutoMovedIndicator";
import { checkAgainRequestOfThread, useCheckAgain } from "./CheckAgainProvider";
import { MessageActionMenu } from "./MessageActionMenu";
import { MessageAttachments } from "./MessageAttachments";
import { MessageBody } from "./MessageBody";
import { MessageSettlementAlert } from "./MessageSettlementAlert";
import { RawMessageView } from "./RawMessageView";

const TrustedSenderBadge = () => (
	<BadgeCheck
		className="inline-block size-4 ml-1 -mt-0.5 text-success align-middle"
		aria-label="Trusted sender"
		data-testid="trusted-sender-badge"
	/>
);

/**
 * Builds the kit's `ThreadMessageData` view shape from an IMAP thread message.
 * The kit reading rows own the row layout; MessageCard supplies the data and
 * injects its interactivity through slots — so the row rhythm has one source of
 * truth and can't drift from Storybook (#945).
 */
const toThreadMessageData = (
	threadMessage: RemitImapThreadMessageResponse,
): ThreadMessageData => ({
	fromName: threadMessage.fromName ?? threadMessage.fromEmail ?? "?",
	fromEmail: threadMessage.fromEmail ?? "",
	snippet: threadMessage.snippet || "",
});

const StarButton = ({
	isStarred,
	onToggleStar,
	isStarPending,
	hoverReveal,
}: {
	isStarred: boolean;
	onToggleStar: () => void;
	isStarPending?: boolean;
	hoverReveal?: boolean;
}) => (
	<Button
		variant="ghost"
		size="icon-xs"
		onClick={(e) => {
			e.stopPropagation();
			onToggleStar();
		}}
		disabled={isStarPending}
		aria-label={isStarred ? "Remove star" : "Add star"}
		className={cn(
			"size-4.5 hover:text-warning disabled:pointer-events-auto",
			isStarred
				? "text-warning"
				: cn(
						"text-faint",
						// Unseen, it lets a finger through to the row, which opens the email.
						hoverReveal &&
							"pointer-events-none opacity-0 group-hover:opacity-100 focus:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:pointer-events-auto",
					),
		)}
	>
		<Star className={cn("size-3.5", isStarred && "fill-current")} />
	</Button>
);

interface MessageCardProps {
	threadMessage: RemitImapThreadMessageResponse;
	isExpanded: boolean;
	isFocused?: boolean;
	onToggle: () => void;
	onToggleStar: () => void;
	isStarPending?: boolean;
	/**
	 * Owning account for the thread's mailbox. Forwarded to
	 * `MessageActionMenu` so the per-message Move trigger can scope its
	 * folder picker to the right account. Optional because the resolver
	 * is async — when omitted the Move trigger is hidden until the lookup
	 * completes.
	 */
	accountId?: string;
	/** The body shows the raw source instead of the email. */
	showRaw: boolean;
	onToggleRaw: () => void;
	/**
	 * One pane fills the screen: the bar at its foot holds the actions, so the
	 * card shows no star and no menu of its own.
	 */
	mobile?: boolean;
	/** The only email in its conversation. In one pane it then has nothing to fold for. */
	alone?: boolean;
	/**
	 * Mobile only: opens the bar's drawer for this message. Left out for an email
	 * that is alone in its conversation, and while the bar isn't there.
	 */
	onMore?: () => void;
}

const CollapsedCard = ({
	threadMessage,
	isFocused,
	onToggle,
	onToggleStar,
	isStarPending,
	mobile,
}: {
	threadMessage: RemitImapThreadMessageResponse;
	isFocused?: boolean;
	onToggle: () => void;
	onToggleStar: () => void;
	isStarPending?: boolean;
	mobile?: boolean;
}) => {
	const date = mobile
		? formatEmailDateTime(threadMessage.sentDate)
		: formatDatePreset(threadMessage.sentDate, "datetime");
	const message = toThreadMessageData(threadMessage);

	return (
		<CollapsedMessage
			message={message}
			onClick={onToggle}
			isFocused={isFocused}
			isUnread={!threadMessage.isRead}
			trailing={
				<>
					{threadMessage.hasAttachment && (
						<Paperclip
							className="size-3 shrink-0 text-faint"
							role="img"
							aria-label="Has an attachment"
						/>
					)}
					<StarButton
						isStarred={threadMessage.hasStars}
						onToggleStar={onToggleStar}
						isStarPending={isStarPending}
						hoverReveal
					/>
					<span
						data-testid="message-date"
						className="shrink-0 text-xs text-faint tabular-nums"
					>
						{date}
					</span>
				</>
			}
		/>
	);
};

const ExpandedCard = ({
	threadMessage,
	messageData,
	isLoading,
	isOffline,
	isError,
	error,
	onRetry,
	isFocused,
	onToggle,
	onToggleStar,
	isStarPending,
	accountId,
	showRaw,
	onToggleRaw,
	mobile,
	alone,
	onMore,
}: {
	threadMessage: RemitImapThreadMessageResponse;
	messageData?: RemitImapDescribeMessageResponse;
	isLoading: boolean;
	isOffline: boolean;
	isError: boolean;
	error: unknown;
	onRetry: () => void;
	isFocused?: boolean;
	onToggle: () => void;
	onToggleStar: () => void;
	isStarPending?: boolean;
	accountId?: string;
	showRaw: boolean;
	onToggleRaw: () => void;
	mobile?: boolean;
	alone?: boolean;
	onMore?: () => void;
}) => {
	const checkAgain = useCheckAgain();
	const date = mobile
		? formatEmailDateTime(threadMessage.sentDate)
		: formatDatePreset(threadMessage.sentDate, "long");
	const isUnread = !threadMessage.isRead;
	const isTrusted =
		messageData?.envelope.from[0]?.flags?.trusted?.value === true;
	// `BlockedFlag`: never load images, even on explicit click. Read alongside
	// `trusted` and handed to the body, which lets blocked win over trusted —
	// including on the header, where a trusted badge beside "you blocked this
	// sender" would tell the user two opposite things about the same address.
	const isBlocked =
		messageData?.envelope.from[0]?.flags?.blocked?.value === true;
	const fromAddressId = messageData?.envelope.from[0]?.addressId;
	const { accounts } = useMailContext();
	const onlyToMe =
		messageData &&
		[...messageData.envelope.to, ...messageData.envelope.cc].every(
			({ normalizedEmail }) =>
				accounts.some(({ email }) => email.toLowerCase() === normalizedEmail),
		);
	const message = toThreadMessageData(threadMessage);

	const autoMovedNode =
		threadMessage.autoMoved || threadMessage.spamReport ? (
			<AutoMovedIndicator
				accountId={accountId}
				messageId={threadMessage.messageId}
				threadId={threadMessage.threadId}
				mailboxId={threadMessage.mailboxId}
				autoMoved={threadMessage.autoMoved}
				spamReport={threadMessage.spamReport}
			/>
		) : null;

	return (
		<ExpandedMessage
			message={message}
			isFocused={mobile ? false : isFocused}
			onHeaderClick={mobile && alone ? undefined : onToggle}
			senderBadge={isTrusted && !isBlocked ? <TrustedSenderBadge /> : undefined}
			trailing={
				<span data-testid="message-date" className="text-xs text-faint">
					{date}
				</span>
			}
			to={
				messageData ? (
					<AddressList label="To" addresses={messageData.envelope.to} />
				) : null
			}
			foldsTo={mobile ? (onlyToMe ? "folded" : "shown") : undefined}
			indicators={
				autoMovedNode || !mobile ? (
					<div className="flex flex-wrap items-center gap-1.5 mt-0.5">
						{autoMovedNode}
						{!mobile && (
							<>
								<div className="flex items-center justify-end gap-1">
									<StarButton
										isStarred={threadMessage.hasStars}
										onToggleStar={onToggleStar}
										isStarPending={isStarPending}
									/>
								</div>
								{isUnread && (
									// biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-label on decorative indicator provides useful context for assistive tech
									<span
										className="size-1.5 rounded-full bg-primary"
										aria-label="Unread"
									/>
								)}
							</>
						)}
					</div>
				) : undefined
			}
			actionMenu={
				mobile ? (
					onMore && (
						<Button
							variant="ghost"
							size="icon"
							aria-label={`More for the email from ${message.fromName}`}
							aria-haspopup="dialog"
							onClick={onMore}
							className="-mt-1.5 -mr-1 size-11 text-muted-foreground [&_svg]:size-5"
						>
							<EllipsisVertical />
						</Button>
					)
				) : (
					<MessageActionMenu
						messageId={threadMessage.messageId}
						threadId={threadMessage.threadId}
						mailboxId={threadMessage.mailboxId}
						isRead={threadMessage.isRead}
						accountId={accountId}
						fromAddressId={fromAddressId}
						isTrusted={isTrusted}
						showRaw={showRaw}
						onToggleRaw={onToggleRaw}
						onCheckAgain={
							checkAgain
								? () =>
										checkAgain.checkAgain(
											[checkAgainRequestOfThread(threadMessage)],
											{ panel: false },
										)
								: undefined
						}
					/>
				)
			}
			body={
				<>
					<MessageSettlementAlert
						threadMessage={threadMessage}
						accountId={accountId}
						className="mt-3"
					/>
					{isLoading ? (
						<div className="mt-3 space-y-2">
							<Skeleton className="h-4" />
							<Skeleton className="h-4 w-3/4" />
							<Skeleton className="h-4 w-1/2" />
						</div>
					) : isOffline ? (
						<div className="mt-3">
							<MessageListOffline />
						</div>
					) : isError && isMessageGoneFromServerError(error) ? (
						<Empty className="mt-3">
							<EmptyHeader>
								<EmptyTitle>
									This message is no longer in its folder on the mail server.
								</EmptyTitle>
								<EmptyDescription>
									Another mail app may have moved or deleted it.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					) : isError && isMessageNotFoundError(error) ? (
						<Empty className="mt-3">
							<EmptyHeader>
								<EmptyTitle>This message has been deleted</EmptyTitle>
							</EmptyHeader>
						</Empty>
					) : isError ? (
						<div className="mt-3">
							<FailureAlert
								title="Couldn't load this message"
								error={whyItFailed(error)}
								onRetry={onRetry}
							/>
						</div>
					) : showRaw ? (
						<div className="mt-3">
							{mobile && (
								<Button
									variant="outline"
									className="mb-3 min-h-11"
									onClick={onToggleRaw}
								>
									Show formatted
								</Button>
							)}
							<RawMessageView messageId={threadMessage.messageId} />
						</div>
					) : (
						<div className="mt-3">
							<MessageBody
								bodyParts={messageData?.bodyParts}
								messageId={threadMessage.messageId}
								fromAddressId={messageData?.envelope.from[0]?.addressId}
								isTrusted={isTrusted}
								isBlocked={isBlocked}
								category={toDisplayCategory(threadMessage.category)}
								subject={threadMessage.subject}
							/>
							<MessageAttachments
								messageId={threadMessage.messageId}
								bodyParts={messageData?.bodyParts}
								hasAttachment={threadMessage.hasAttachment}
								className="mt-4"
							/>
						</div>
					)}
				</>
			}
		/>
	);
};

export const MessageCard = ({
	threadMessage,
	isExpanded,
	isFocused,
	onToggle,
	onToggleStar,
	isStarPending,
	accountId,
	showRaw,
	onToggleRaw,
	mobile,
	alone,
	onMore,
}: MessageCardProps) => {
	const {
		data: messageData,
		isLoading,
		isPlaceholderData,
		isPaused,
		isError,
		error,
		refetch,
	} = useQuery({
		...messageOperationsDescribeMessageOptions({
			path: { messageId: threadMessage.messageId },
		}),
		enabled: isExpanded,
	});
	const isOffline = useNoConnection({
		data: messageData,
		isPlaceholderData,
		isPaused,
		error,
	});

	if (!isExpanded) {
		return (
			<CollapsedCard
				threadMessage={threadMessage}
				isFocused={isFocused}
				onToggle={onToggle}
				onToggleStar={onToggleStar}
				isStarPending={isStarPending}
				mobile={mobile}
			/>
		);
	}

	return (
		<ExpandedCard
			threadMessage={threadMessage}
			messageData={messageData}
			isLoading={isLoading}
			isOffline={isOffline}
			isError={isError}
			error={error}
			onRetry={() => refetch()}
			isFocused={isFocused}
			onToggle={onToggle}
			onToggleStar={onToggleStar}
			isStarPending={isStarPending}
			accountId={accountId}
			showRaw={showRaw}
			onToggleRaw={onToggleRaw}
			mobile={mobile}
			alone={alone}
			onMore={onMore}
		/>
	);
};
