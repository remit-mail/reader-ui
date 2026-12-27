import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Empty,
	EmptyHeader,
	EmptyTitle,
	FailureAlert,
	MessageListOffline,
	MobileReadingPane,
	type NeighbourMail,
	Skeleton,
} from "@remit/ui";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { useInboxMailbox, useJunkMailbox } from "../../hooks/useArchiveMailbox";
import { useKeyboardNavigation } from "../../hooks/useKeyboardNavigation";
import { useMailboxAccount } from "../../hooks/useMailboxAccount";
import { useMarkAsRead } from "../../hooks/useMarkAsRead";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useThreadConversation } from "../../hooks/useThreadRow";
import { useToggleStar } from "../../hooks/useToggleStar";
import { isAutoMoveInEffect } from "../../lib/auto-moved";
import { whyItFailed } from "../../lib/error-classifier";
import {
	keepOpenedFolders,
	startOpenedFolders,
} from "../../lib/opened-folders";
import {
	type ReplyMode,
	useOpenReply,
	useOpenThreadPath,
	useReplySurface,
} from "../../routing";
import { ConversationCompose } from "../compose/ConversationCompose";
import { useDeleteConfirm } from "./DeleteConfirmProvider";
import { LoadMore } from "./LoadMore";
import { MessageCard } from "./MessageCard";
import { type EmailDrawer, OpenEmailBar } from "./OpenEmailBar";
import { SpamBannerSlot } from "./SpamBannerSlot";

interface ConversationViewProps {
	threadId: string;
	mailboxId: string;
	subject?: string;
	/**
	 * The messageId of the row the user clicked in the thread list. When
	 * provided, this message is expanded on open (in addition to the newest
	 * message) so that viewing an older unread message marks it as read.
	 */
	selectedMessageId?: string;
	/**
	 * The row the reader opened. Its spam verdict decides the banner between
	 * the header and the body.
	 */
	spamRow?: RemitImapThreadMessageResponse;
	/**
	 * Callback for Why on the spam banner — opens / focuses the intelligence
	 * sidebar.
	 */
	onOpenIntelligence?: () => void;
	/**
	 * Back to the list, from the phone's bar. Desktop callers omit it: the list
	 * stays beside the conversation.
	 */
	onBack?: () => void;
	/**
	 * Mobile only: the mail a swipe opens, in the list the thread was opened
	 * from. Omitted at either end of it.
	 */
	next?: NeighbourMail;
	previous?: NeighbourMail;
	/** What a swipe past the last mail says, while the list may hold more. */
	pastLast?: string;
	/**
	 * The message list is on screen beside this conversation, so it — not this
	 * pane — owns j/k, the arrows and Enter. Both used to act on the same
	 * press, moving two cursors at once (#723). Answering the conversation is
	 * unaffected: r, R and f are the open thread's at every width.
	 */
	listOnScreen?: boolean;
}

const LoadingSkeleton = () => (
	<div className="grid max-w-3xl gap-4 p-5">
		<Skeleton className="h-6 w-2/3" />
		<Skeleton className="h-10 w-1/2" />
		<Skeleton className="h-24" />
	</div>
);

export const ConversationView = ({
	threadId,
	mailboxId,
	subject,
	selectedMessageId,
	spamRow,
	onOpenIntelligence,
	onBack,
	next,
	previous,
	pastLast,
	listOnScreen = false,
}: ConversationViewProps) => {
	const isDesktop = useIsDesktop();
	const { accountId: mailboxAccountId } = useMailboxAccount(mailboxId);
	// Newest first, under the reply that answers it. The turn a reader came for
	// is the last one, and reading it should not cost a scroll past everything
	// that led to it.
	const {
		threads: messages,
		isLoading,
		isOffline,
		isFetching,
		isError,
		error,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	} = useThreadConversation(threadId);
	const latestMessage = messages.at(0);

	// The older mail follows by itself, below what is on screen, so that an action
	// on the conversation and the number of its mails cover all of it.
	useEffect(() => {
		if (hasNextPage && !isFetching && !isFetchNextPageError) fetchNextPage();
	}, [hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

	const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

	// A move names the folder a message was in when the person opened it. The row they
	// opened says so first: the conversation can already know better.
	// biome-ignore lint/correctness/useExhaustiveDependencies: a row that changes later isn't what they opened.
	useEffect(() => {
		startOpenedFolders(spamRow);
		return () => startOpenedFolders();
	}, [threadId]);

	const { setOpenThread } = useDeleteConfirm();
	useEffect(() => {
		setOpenThread(threadId);
		return () => setOpenThread(undefined);
	}, [threadId, setOpenThread]);

	// Track which messages are expanded
	// By default, the latest message is expanded
	const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
	const { inboxMailboxId } = useInboxMailbox(mailboxAccountId);
	const { junkMailboxId } = useJunkMailbox(mailboxAccountId);
	useEffect(() => {
		if (isFetching) return;
		// Only an open card has the badge, and a spam report takes its place.
		keepOpenedFolders(
			messages,
			({ messageId, mailboxId, autoMoved, spamReport }) =>
				expandedIds.has(messageId) &&
				!spamReport &&
				isAutoMoveInEffect(autoMoved, mailboxId, {
					inboxMailboxId,
					junkMailboxId,
				}),
		);
	}, [messages, isFetching, expandedIds, inboxMailboxId, junkMailboxId]);
	const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
	// The newest email as the conversation opened, for an address that names none.
	const [newestId, setNewestId] = useState<string>();
	const [focusedIndex, setFocusedIndex] = useState(0);
	const [rawIds, setRawIds] = useState<ReadonlySet<string>>(new Set());
	const [drawer, setDrawer] = useState<EmailDrawer>({
		open: false,
		shows: "more",
	});

	// Reset and expand the latest message when thread changes or messages load.
	// Also expand the selected message (the row the user clicked in the list)
	// so that an older unread message is visible and gets marked as read.
	useEffect(() => {
		if (messages.length > 0 && threadId !== currentThreadId) {
			setCurrentThreadId(threadId);
			setNewestId(messages[0].messageId);
			// The selected message can still be on its way with the older mail.
			setExpandedIds(
				new Set(
					[messages[0].messageId, selectedMessageId].filter(
						(id) => id !== undefined,
					),
				),
			);
			setFocusedIndex(0);
			setRawIds(new Set());
		}
	}, [threadId, messages, currentThreadId, selectedMessageId]);

	const toggleExpanded = useCallback((messageId: string) => {
		setExpandedIds((prev) => {
			const next = new Set(prev);
			if (!next.delete(messageId)) next.add(messageId);
			return next;
		});
	}, []);

	const toggleRaw = useCallback((messageId: string) => {
		setRawIds((prev) => {
			const next = new Set(prev);
			if (!next.delete(messageId)) next.add(messageId);
			return next;
		});
	}, []);

	// Scroll focused message into view. j and k walk the pane as it reads, so
	// the index they move is over the displayed order, not the fetched one.
	const scrollToMessage = useCallback(
		(index: number) => {
			const message = messages[index];
			if (!message) return;
			const element = messageRefs.current.get(message.threadMessageId);
			element?.scrollIntoView({ behavior: "smooth", block: "nearest" });
		},
		[messages],
	);

	// Keyboard navigation handlers
	const focusNext = useCallback(() => {
		if (messages.length === 0) return;
		const nextIndex = Math.min(focusedIndex + 1, messages.length - 1);
		setFocusedIndex(nextIndex);
		scrollToMessage(nextIndex);
	}, [messages.length, focusedIndex, scrollToMessage]);

	const focusPrevious = useCallback(() => {
		if (messages.length === 0) return;
		const prevIndex = Math.max(focusedIndex - 1, 0);
		setFocusedIndex(prevIndex);
		scrollToMessage(prevIndex);
	}, [messages.length, focusedIndex, scrollToMessage]);

	const toggleFocusedMessage = useCallback(() => {
		const message = messages[focusedIndex];
		if (message) {
			toggleExpanded(message.messageId);
		}
	}, [messages, focusedIndex, toggleExpanded]);

	useMarkAsRead({
		messages,
		expandedIds,
		threadId,
		mailboxId,
	});

	// Star toggle functionality
	const {
		toggleStar,
		isPending: isStarPending,
		pendingMessageId,
	} = useToggleStar({
		threadId,
		mailboxId,
		messages,
	});

	// The reply is a segment under the message it answers, so what is being
	// written and which turn it answers are the address's to state. Nothing here
	// keeps a second opinion about whether a composer is up.
	const reply = useReplySurface();
	const openReply = useOpenReply();

	// Which turn a verb aimed at the whole conversation answers: the message the
	// address names, or the latest turn when it names none. A per-message button
	// passes its own instead, which the address could not express before this.
	const answeredMessageId = selectedMessageId ?? latestMessage?.messageId;

	const replyWith = useCallback(
		(mode: ReplyMode, messageId: string | undefined) => {
			if (!messageId) return;
			openReply({ threadId, messageId, mode });
		},
		[openReply, threadId],
	);

	const handleReply = useCallback(
		() => replyWith("reply", answeredMessageId),
		[replyWith, answeredMessageId],
	);

	const handleReplyAll = useCallback(
		() => replyWith("reply-all", answeredMessageId),
		[replyWith, answeredMessageId],
	);

	const handleForward = useCallback(
		() => replyWith("forward", answeredMessageId),
		[replyWith, answeredMessageId],
	);

	// Compose opens at the head of the pane, which from halfway down a long
	// thread is several screens up: without this, replying looks like nothing
	// happening. Aligned on its top edge, where the recipients are, and left
	// alone afterwards — it grows downward as it is written into, so following
	// its height would pull the rows being typed into off the top.
	//
	// Keyed on what is being answered and how, not on the draft under it: the
	// address gains a draft segment while the reader types, and scrolling there
	// would move the pane mid-sentence.
	const composeRef = useRef<HTMLDivElement>(null);
	const answering =
		reply?.kind === "reply"
			? `${reply.mode}:${reply.sourceMessageId}`
			: undefined;
	useEffect(() => {
		if (!answering) return;
		composeRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "start",
		});
	}, [answering]);

	// Register keyboard shortcuts
	useKeyboardNavigation({
		enabled: !isLoading && messages.length > 0 && reply === undefined,
		bindings: [
			// Left unbound rather than bound and guarded: an unbound key is never
			// preventDefault-ed, so it reaches the list's own window listener
			// instead of the two racing on one press.
			...(listOnScreen
				? []
				: [
						{
							key: "j",
							action: "focusNext" as const,
							handler: focusNext,
							preventDefault: true,
						},
						{
							key: "ArrowDown",
							action: "focusNext" as const,
							handler: focusNext,
							preventDefault: true,
						},
						{
							key: "k",
							action: "focusPrevious" as const,
							handler: focusPrevious,
							preventDefault: true,
						},
						{
							key: "ArrowUp",
							action: "focusPrevious" as const,
							handler: focusPrevious,
							preventDefault: true,
						},
						{
							key: "Enter",
							action: "openFocused" as const,
							handler: toggleFocusedMessage,
							preventDefault: true,
						},
						{
							key: "o",
							action: "openFocused" as const,
							handler: toggleFocusedMessage,
							preventDefault: true,
						},
					]),
			{
				key: "r",
				action: "reply" as const,
				handler: handleReply,
				preventDefault: true,
			},
			{
				key: "R",
				action: "replyAll" as const,
				handler: handleReplyAll,
				noModifiers: false,
				preventDefault: true,
			},
			{
				key: "f",
				action: "forward" as const,
				handler: handleForward,
				preventDefault: true,
			},
		],
	});

	const displaySubject =
		subject ||
		messages.at(-1)?.subject ||
		(messages.length > 0 ? "(No subject)" : "");

	// The email the phone's bar acts on: the one the address names, or the newest
	// when it names none. It stays that email for as long as the conversation is
	// open. When it is gone there is no bar, because another email's would sit under
	// the same thumb. `selectedMessageId` can't say which it is,
	// because it falls back to the list's row. While the conversation is on its way,
	// the row stands in when it is the email the address names, so a first tap
	// works. A reply has its own bar, and a conversation that failed has nothing to
	// act on.
	const named = useOpenThreadPath()?.messageId;
	const isComing = isLoading || hasNextPage;
	const emailOnScreen = () => {
		const actsOn = named ?? (threadId === currentThreadId && newestId);
		const email = messages.find(({ messageId }) => messageId === actsOn);
		if (email || !isComing) return email;
		return named && spamRow?.messageId === named ? spamRow : undefined;
	};
	const barEmail = reply || isError ? undefined : emailOnScreen();
	// The drawer stays with the email it was opened for. It closes when that is gone,
	// and when another conversation opens.
	const drawerEmail = messages.find(
		({ messageId }) => messageId === drawer.about?.messageId,
	);
	const isDrawersThread = drawer.about?.threadId === threadId;
	if (drawer.open && !(isDrawersThread && (drawerEmail || isComing)))
		setDrawer({ ...drawer, open: false });
	// One open email that the bar also acts on needs no line saying so.
	const openMessages = messages.filter(({ messageId }) =>
		expandedIds.has(messageId),
	);
	const saysWhich =
		barEmail !== undefined &&
		threadId === currentThreadId &&
		messages.length > 1 &&
		!(openMessages.length === 1 && openMessages[0] === barEmail);

	// The phone's top line holds the way back, so it stands over every state: a
	// conversation that is on its way, failed or empty can still be left.
	const back = onBack ?? (() => undefined);
	const onPhone = (body: ReactNode) => (
		<MobileReadingPane
			id={threadId}
			subject={displaySubject}
			onBack={back}
			bar={
				barEmail && (
					<OpenEmailBar
						email={barEmail}
						about={
							drawerEmail ?? ((isDrawersThread && drawer.about) || barEmail)
						}
						saysWhich={saysWhich}
						drawer={drawer}
						onDrawerChange={setDrawer}
						onBack={back}
						onReply={replyWith}
						onToggleStar={({ messageId, hasStars }) =>
							toggleStar(messageId, hasStars)
						}
						rawIds={rawIds}
						onToggleRaw={toggleRaw}
						onDetails={
							barEmail.messageId === spamRow?.messageId
								? onOpenIntelligence
								: undefined
						}
					/>
				)
			}
			next={next}
			previous={previous}
			pastLast={pastLast}
			swipes={reply === undefined}
		>
			{body}
		</MobileReadingPane>
	);

	if (isLoading) {
		const loading = <LoadingSkeleton />;
		return isDesktop ? loading : onPhone(loading);
	}

	if (isOffline) {
		const offline = <MessageListOffline />;
		return isDesktop ? offline : onPhone(offline);
	}

	// A reply addressed over a conversation that never arrived says why the
	// composer is not there, rather than repeating the read failure unchanged —
	// otherwise pressing Reply on a failed thread changes the address and nothing
	// on screen, which is the shape of a broken button.
	if (isError) {
		const failed = (
			<div className="p-4">
				<FailureAlert
					className="max-w-3xl"
					title={
						reply
							? "Couldn't load this conversation, so there is nothing to answer"
							: "Couldn't load this conversation"
					}
					error={whyItFailed(error)}
					onRetry={() => refetch()}
				/>
			</div>
		);
		return isDesktop ? failed : onPhone(failed);
	}

	// An address naming a reply over a conversation with nothing in it says so.
	// The mailbox is shared with other clients, so a thread can empty underneath
	// the reader between opening it and answering it, and a composer that simply
	// failed to appear reads as a broken button.
	if (messages.length === 0) {
		const empty = (
			<div className="h-full p-4">
				{reply ? (
					<FailureAlert
						title="There is nothing here to answer"
						error="This conversation has no messages left. Another mail client may have moved or deleted them."
					/>
				) : (
					<Empty className="h-full">
						<EmptyHeader>
							<EmptyTitle>No messages in this thread</EmptyTitle>
						</EmptyHeader>
					</Empty>
				)}
			</div>
		);
		return isDesktop ? empty : onPhone(empty);
	}

	const messageCount = messages.length;

	// Message list wrapper — no extra x-padding; each MessageCard handles
	// its own px-5 inset. On mobile the pane's bar acts on one email, and each
	// open email of a longer conversation has a More of its own, which opens the
	// bar's drawer for it.
	const renderMessages = (mobile: boolean) => (
		<div data-testid="conversation-messages">
			{messages.map((message, index) => (
				<div
					key={message.threadMessageId}
					ref={(el) => {
						if (el) messageRefs.current.set(message.threadMessageId, el);
					}}
				>
					<MessageCard
						threadMessage={message}
						isExpanded={expandedIds.has(message.messageId)}
						isFocused={index === focusedIndex}
						onToggle={() => toggleExpanded(message.messageId)}
						onToggleStar={() => toggleStar(message.messageId, message.hasStars)}
						isStarPending={
							isStarPending && pendingMessageId === message.messageId
						}
						accountId={mailboxAccountId}
						showRaw={rawIds.has(message.messageId)}
						onToggleRaw={() => toggleRaw(message.messageId)}
						mobile={mobile}
						// The bar holds the drawer.
						onMore={
							barEmail && messageCount > 1
								? () =>
										setDrawer({
											open: true,
											shows: "more",
											about: message,
										})
								: undefined
						}
					/>
				</div>
			))}
			{hasNextPage && (
				<LoadMore
					isLoading={isFetchingNextPage || !isFetchNextPageError}
					hasFailed={isFetchNextPageError}
					onLoadMore={fetchNextPage}
				/>
			)}
		</div>
	);

	// The reply leads the pane, above the turn it answers: what is being written
	// is what the reader came back for, and it is not something to go looking
	// for under a thread. It scrolls with the conversation rather than floating
	// over it, so the pane has one scrollbar whether or not a reply is open.
	//
	// A segment naming no mode is a hand-typed address, and it says so where the
	// composer would have been rather than opening nothing: the conversation
	// behind it is still open and still readable.
	const compose = reply && (
		<div ref={composeRef}>
			{reply.kind === "reply" ? (
				<ConversationCompose surface={reply} />
			) : (
				<div className="p-4">
					<FailureAlert
						title="That is not a way to answer a message"
						error={`"${reply.segment}" is not reply, reply-all or forward.`}
					/>
				</div>
			)}
		</div>
	);

	// The subject scrolls with the thread body; the toolbar has none.
	const header = (
		<header className="px-5 pt-3 pb-3">
			<h1 className="max-w-2xl text-lg font-semibold leading-snug text-foreground">
				{displaySubject}
			</h1>
			<p className="mt-1 text-xs text-faint">
				{messageCount}
				{hasNextPage && "+"} {messageCount === 1 ? "message" : "messages"}
			</p>
		</header>
	);

	// The phishing warning leads the scroll content.
	if (!isDesktop)
		return onPhone(
			<>
				{spamRow && (
					<SpamBannerSlot
						row={spamRow}
						onOpenIntelligence={onOpenIntelligence}
					/>
				)}
				{compose}
				{renderMessages(true)}
			</>,
		);

	return (
		<article className="h-full flex flex-col">
			{header}
			{spamRow && (
				<SpamBannerSlot row={spamRow} onOpenIntelligence={onOpenIntelligence} />
			)}
			{/* The one scroller in the pane. The reply and the thread are both in
			    it, so neither has a scrollbar of its own and neither is squeezed
			    by the height the other takes. */}
			<div className="min-h-0 flex-1 overflow-auto">
				{compose}
				{renderMessages(false)}
			</div>
		</article>
	);
};
