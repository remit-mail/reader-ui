/**
 * CollectionPane — compound component for a list that spans accounts: the
 * unified inbox (/mail/inbox), the Flagged virtual mailbox (/mail/flagged) and
 * a label (/mail/label/$labelId).
 *
 * It resolves the open thread and owns the list / reading / phone slots. The
 * list itself is a FLAT inbox of the collection's mail (see `CollectionList`).
 *
 * The row prefers the collection listing, the same query that produced the rows,
 * and falls back to resolving the thread on its own when the address names
 * one the listing doesn't hold. The unified listing is INBOX-scoped, so
 * resolving against it left every starred thread filed elsewhere — Sent, an
 * archive folder, anything past the inbox window — visible in the list but
 * impossible to open (issue #70).
 *
 * Usage in the list layout route:
 *
 *   <CollectionPane collection={STARRED} title="Starred" thread={useOpenThreadPath()}>
 *     <MailShell
 *       list={<CollectionPane.List />}
 *       reading={<Outlet />}
 *     />
 *   </CollectionPane>
 *
 * On phone, use `<CollectionPane.Phone />` instead.
 */
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { ReadingPaneEmpty } from "@remit/ui";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
} from "react";
import {
	type CollectionListData,
	useCollectionList,
} from "../../hooks/useCollectionList";
import {
	type OnDeleteMessages,
	useDeleteMessages,
} from "../../hooks/useDeleteMessages";
import { useIntelligenceDrawer } from "../../hooks/useIntelligenceDrawer";
import { useIntelligenceSurface } from "../../hooks/useIntelligenceSurface";
import { useToggleReadFor } from "../../hooks/useMarkAsRead";
import {
	type ThreadActions,
	useThreadActions,
} from "../../hooks/useThreadActions";
import { useThreadRow } from "../../hooks/useThreadRow";
import {
	type TriageContext,
	useTriageContext,
	useTriageLayer,
} from "../../hooks/useTriageLayer";
import type { ThreadCollection } from "../../lib/collection-criteria";
import type { ConversationTarget } from "../../lib/conversation-target";
import { useMailContext } from "../../lib/mail-context";
import {
	type OpenThreadPath,
	type OpenThreadTarget,
	type ReplyMode,
	replyToThread,
	useCloseThread,
	useGoToSection,
	useIsComposing,
	useIsReplying,
	useOpenReply,
	useOpenThread,
} from "../../routing";
import { useReplyWithText } from "../compose/reply-with-times";
import { CollectionList } from "./CollectionList";
import { ConversationView } from "./ConversationView";
import { IntelligenceDrawer } from "./IntelligenceDrawer";
import { IntelligencePane } from "./IntelligencePane";
import { MessageToolbar } from "./MessageToolbar";
import type { OpenMessageOptions } from "./ThreadListInteraction";

/* ------------------------------------------------------------------ */
/* Context                                                              */
/* ------------------------------------------------------------------ */

interface CollectionPaneContextValue {
	collection: ThreadCollection;
	/** What the list header and the empty state call the collection. */
	title: string;
	list: CollectionListData;
	/** The row the reader pointed at, which is the one the list highlights. */
	selectedMessageId: string | undefined;
	selectedThread: RemitImapThreadMessageResponse | undefined;
	/** The conversation the pane shows, or none when the address names no thread. */
	conversation: ConversationTarget | undefined;
	onOpenThread: (
		target: OpenThreadTarget,
		options?: OpenMessageOptions,
	) => void;
	onCloseThread: () => void;
	/** The rows either side of the open one — the phone's swipe gestures. */
	nextThread: OpenThreadTarget | undefined;
	previousThread: OpenThreadTarget | undefined;
	/**
	 * Toolbar verbs for the open thread, keyed by the thread's own mailbox and
	 * account — a collection spans accounts, so there is no route mailbox to key by.
	 */
	actions: ThreadActions;
	/**
	 * Answer the conversation the address has open. Absent when it names none,
	 * which is what the toolbar turns into its own explanation.
	 */
	onReply: ((mode: ReplyMode) => void) | undefined;
	/** Keyboard, multi-select and next/previous, shared with the mailbox view. */
	triage: TriageContext;
	onDeleteMessages: OnDeleteMessages;
	/**
	 * Deselects the open message when it's the one a mutation just removed
	 * from view — wired into every mutation that can take the open message out
	 * of view (delete, report-spam/undo), so the reading pane and intelligence
	 * panel never keep rendering a message that's left the list.
	 */
	handleDeselectIfRemoved: (removedIds: string[]) => void;
}

const CollectionPaneCtx = createContext<CollectionPaneContextValue | null>(
	null,
);

function useCollectionPane(): CollectionPaneContextValue {
	const ctx = useContext(CollectionPaneCtx);
	if (!ctx)
		throw new Error("CollectionPane.* must be used inside <CollectionPane>");
	return ctx;
}

/* ------------------------------------------------------------------ */
/* Provider                                                             */
/* ------------------------------------------------------------------ */

interface CollectionPaneProps {
	collection: ThreadCollection;
	title: string;
	/** The open conversation, as the address states it. */
	thread: OpenThreadPath | undefined;
	children: ReactNode;
}

function CollectionPaneProvider({
	collection,
	title,
	thread,
	children,
}: CollectionPaneProps) {
	const openThread = useOpenThread();
	const closeThread = useCloseThread();
	const goToSection = useGoToSection();
	const { searchInput } = useMailContext();
	const threadId = thread?.threadId;
	const pointedAtMessageId = thread?.messageId;

	const list = useCollectionList(collection);
	const { threads, rows } = list;

	// The row the collection listing itself holds, preferred because a mutation
	// patches it in place. A thread reached from a cold address is in no listing
	// here and answers for itself — the folder it is filed in is the thread's own
	// data, so a collection spanning folders costs the URL nothing.
	const listedThread = useMemo(() => {
		if (!threadId) return undefined;
		return (
			threads.find((t) => t.messageId === pointedAtMessageId) ??
			threads.find((t) => t.threadId === threadId)
		);
	}, [threads, threadId, pointedAtMessageId]);
	const ownRow = useThreadRow(threadId, pointedAtMessageId);
	const selectedThread = listedThread ?? ownRow;

	const selectedMessageId = pointedAtMessageId ?? selectedThread?.messageId;

	const conversation = useMemo<ConversationTarget | undefined>(() => {
		if (!threadId) return undefined;
		return {
			threadId,
			mailboxId: selectedThread?.mailboxId ?? "",
			subject: selectedThread?.subject,
			messageId: selectedMessageId,
			row: selectedThread,
		};
	}, [threadId, selectedThread, selectedMessageId]);

	const handleOpenThread = useCallback(
		(target: OpenThreadTarget, options?: OpenMessageOptions) => {
			openThread(target, { replace: options?.replace, query: searchInput });
		},
		[openThread, searchInput],
	);

	const handleDeselectIfRemoved = useCallback(
		(removedIds: string[]) => {
			if (!selectedMessageId) return;
			if (!removedIds.includes(selectedMessageId)) return;
			closeThread();
		},
		[selectedMessageId, closeThread],
	);

	const actions = useThreadActions({
		thread: selectedThread,
		isOpen: true,
		onAfterOptimisticRemove: handleDeselectIfRemoved,
	});

	const triage = useTriageContext();

	// A collection selection spans accounts and mailboxes, so the listings these
	// patch are resolved from each message's own mailbox — the open thread's is
	// only the fallback.
	const { deleteMessages } = useDeleteMessages({
		mailboxId: selectedThread?.mailboxId ?? "",
		onAfterOptimisticRemove: handleDeselectIfRemoved,
	});
	const { toggleReadFor } = useToggleReadFor({
		mailboxId: selectedThread?.mailboxId ?? "",
		messages: threads,
	});

	const focusedThreadId = triage.focusedMessageId;
	const focusedThread = useMemo(
		() => threads.find((t) => t.messageId === focusedThreadId),
		[threads, focusedThreadId],
	);
	const triageTarget = focusedThread ?? selectedThread;
	const triageActions = useThreadActions({
		thread: triageTarget,
		isOpen: triageTarget?.messageId === selectedMessageId,
	});

	// The toolbar answers the conversation on screen; the keyboard answers the
	// row the cursor is on, which may be one the address has not opened yet.
	// Both are one navigation, because the mode and the message it answers are
	// segments of the same address — there is no open-it-first step for the
	// answering half to be dropped from.
	const isComposing = useIsComposing();
	const isReplying = useIsReplying();
	const openReply = useOpenReply();
	const replyToOpenThread = useMemo(
		() => replyToThread(openReply, threadId, selectedMessageId),
		[openReply, threadId, selectedMessageId],
	);

	const replyToFocusedThread = useMemo(() => {
		if (!triageTarget) return undefined;
		return (mode: ReplyMode) =>
			openReply({
				threadId: triageTarget.threadId,
				messageId: triageTarget.messageId,
				mode,
			});
	}, [openReply, triageTarget]);

	const { nextMessageId, previousMessageId } = useTriageLayer({
		context: triage,
		orderedIds: rows.map((row) => row.id),
		selectedMessageId,
		// The list stays mounted under both writing surfaces, so the triage keys
		// would otherwise fire at the message behind whatever is being typed — or
		// answer a row the cursor moved to while a reply was open.
		enabled: !isComposing && !isReplying,
		hasOpenThread: threadId !== undefined,
		onClose: closeThread,
		handlers: {
			reply: () => replyToFocusedThread?.("reply"),
			replyAll: () => replyToFocusedThread?.("reply-all"),
			forward: () => replyToFocusedThread?.("forward"),
			// The list takes any verb aimed at its selection and opens the wizard
			// on it, so a shortcut can never reach a bulk action the bar would have
			// reviewed. What comes back here is a verb aimed at the bare cursor.
			delete: () => {
				if (triage.listCommandsRef.current?.requestVerb("delete")) return;
				triageActions.deleteThread();
			},
			toggleStar: triageActions.toggleStar,
			toggleRead: () => {
				if (triage.listCommandsRef.current?.requestVerb("markRead")) return;
				if (!triageTarget) return;
				toggleReadFor([triageTarget.messageId], !triageTarget.isRead);
			},
			goInbox: () => goToSection("inbox"),
			goFlagged: () => goToSection("flagged"),
			goSettings: () => goToSection("settings"),
		},
	});

	// The swipe gestures open a whole conversation, so the adjacent row has to
	// name its thread. The collection listing is where that is looked up, so a row
	// it does not hold offers no gesture rather than a tap that goes nowhere.
	const adjacentThread = useCallback(
		(messageId: string | undefined): OpenThreadTarget | undefined => {
			if (!messageId) return undefined;
			const row = threads.find((t) => t.messageId === messageId);
			return row ? { threadId: row.threadId, messageId } : undefined;
		},
		[threads],
	);

	const ctx: CollectionPaneContextValue = {
		collection,
		title,
		list,
		selectedMessageId,
		selectedThread,
		conversation,
		onOpenThread: handleOpenThread,
		onCloseThread: closeThread,
		nextThread: adjacentThread(nextMessageId),
		previousThread: adjacentThread(previousMessageId),
		actions,
		onReply: replyToOpenThread,
		triage,
		onDeleteMessages: (ids, eraseConfirmed) =>
			deleteMessages(
				ids.map((id) => {
					const message = threads.find((message) => message.messageId === id);
					if (!message?.accountId)
						throw new Error("Missing original message placement");
					return {
						id,
						accountId: message.accountId,
						mailboxId: message.mailboxId,
					};
				}),
				eraseConfirmed,
			),
		handleDeselectIfRemoved,
	};

	return (
		<CollectionPaneCtx.Provider value={ctx}>
			{children}
		</CollectionPaneCtx.Provider>
	);
}

/* ------------------------------------------------------------------ */
/* Sub-views                                                            */
/* ------------------------------------------------------------------ */

/** Flat collection list. Mount in the `list` slot of `AppShellSlotted`. */
function CollectionListSlot() {
	const {
		collection,
		title,
		list,
		selectedMessageId,
		onOpenThread,
		triage,
		onDeleteMessages,
	} = useCollectionPane();
	return (
		<CollectionList
			collection={collection}
			title={title}
			list={list}
			selectedMessageId={selectedMessageId}
			onOpenThread={onOpenThread}
			commandsRef={triage.listCommandsRef}
			onTriageContextChange={triage.onTriageContextChange}
			onDeleteMessages={onDeleteMessages}
		/>
	);
}

/**
 * Reading pane: toolbar + ConversationView.
 * Mount in the `reading` slot of `AppShellSlotted`. Only rendered ≥ 1024px.
 */
function CollectionReading() {
	const replyWithText = useReplyWithText();
	const {
		conversation,
		selectedThread,
		actions,
		onReply,
		handleDeselectIfRemoved,
		onOpenThread,
	} = useCollectionPane();
	const hasThread = Boolean(conversation);
	const intelligence = useIntelligenceSurface(conversation?.threadId);

	return (
		<>
			<section className="flex h-full w-full min-w-0 flex-col bg-background">
				<MessageToolbar
					hasThread={hasThread}
					intelligenceOpen={intelligence.isShowing}
					canToggleIntelligence={intelligence.canToggle}
					onToggleIntelligence={intelligence.toggle}
					onReply={onReply ? () => onReply("reply") : undefined}
					onReplyAll={onReply ? () => onReply("reply-all") : undefined}
					onForward={onReply ? () => onReply("forward") : undefined}
					onDelete={hasThread ? actions.deleteThread : undefined}
					onToggleStar={hasThread ? actions.toggleStar : undefined}
					isStarred={actions.isStarred}
					moveContext={
						hasThread && actions.accountId && actions.mailboxId
							? {
									accountId: actions.accountId,
									currentMailboxId: actions.mailboxId,
									onMove: actions.moveThread,
								}
							: undefined
					}
				/>
				<div className="min-h-0 flex-1 overflow-hidden">
					{conversation ? (
						<ConversationView
							threadId={conversation.threadId}
							mailboxId={conversation.mailboxId}
							subject={conversation.subject}
							selectedMessageId={conversation.messageId}
							spamRow={conversation.row}
							onOpenIntelligence={intelligence.open}
							listOnScreen
						/>
					) : (
						<ReadingPaneEmpty />
					)}
				</div>
			</section>
			<IntelligenceDrawer
				isOpen={intelligence.drawerOpen}
				onClose={intelligence.closeDrawer}
				thread={selectedThread}
				accountId={selectedThread?.accountId}
				onAfterOptimisticRemove={handleDeselectIfRemoved}
				onReplyWithText={replyWithText}
				onOpenThread={onOpenThread}
			/>
		</>
	);
}

/**
 * Intelligence pane: IntelligencePane for the open thread.
 * Mount in the `intelligence` slot of `AppShellSlotted`. Only rendered ≥ 1280px.
 */
function CollectionIntelligence() {
	const replyWithText = useReplyWithText();
	const { selectedThread, handleDeselectIfRemoved, onOpenThread } =
		useCollectionPane();
	const { onToggleIntelligence } = useMailContext();

	return (
		<IntelligencePane
			onClose={onToggleIntelligence}
			thread={selectedThread}
			accountId={selectedThread?.accountId}
			onAfterOptimisticRemove={handleDeselectIfRemoved}
			onReplyWithText={replyWithText}
			onOpenThread={onOpenThread}
		/>
	);
}

/** Phone view: ConversationView when a thread is open, else the flat list. */
function CollectionPhone() {
	const replyWithText = useReplyWithText();
	const {
		selectedThread,
		conversation,
		onCloseThread,
		onOpenThread,
		nextThread,
		previousThread,
		handleDeselectIfRemoved,
	} = useCollectionPane();
	const drawer = useIntelligenceDrawer(conversation?.threadId ?? null);

	if (conversation) {
		return (
			<>
				<ConversationView
					threadId={conversation.threadId}
					mailboxId={conversation.mailboxId}
					subject={conversation.subject}
					selectedMessageId={conversation.messageId}
					spamRow={conversation.row}
					onBack={onCloseThread}
					onOpenIntelligence={drawer.toggle}
					onSwipeNext={nextThread ? () => onOpenThread(nextThread) : undefined}
					onSwipePrevious={
						previousThread ? () => onOpenThread(previousThread) : undefined
					}
					mobileIntelligenceOpen={drawer.isOpen}
				/>
				<IntelligenceDrawer
					isOpen={drawer.isOpen}
					onClose={drawer.close}
					thread={selectedThread}
					accountId={selectedThread?.accountId}
					onAfterOptimisticRemove={handleDeselectIfRemoved}
					onReplyWithText={replyWithText}
					onOpenThread={onOpenThread}
				/>
			</>
		);
	}

	return (
		<div className="h-full">
			<CollectionListSlot />
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* Compound component assembly                                          */
/* ------------------------------------------------------------------ */

const CollectionPane = Object.assign(CollectionPaneProvider, {
	List: CollectionListSlot,
	Reading: CollectionReading,
	Intelligence: CollectionIntelligence,
	Phone: CollectionPhone,
});

export { CollectionPane };
