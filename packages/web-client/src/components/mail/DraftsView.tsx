/**
 * DraftsView — segmented Drafts folder view.
 *
 * Renders two labeled sections when the open mailbox is an account's IMAP
 * \Drafts special-use folder (issue #505):
 *
 *   1. "Not yet sent (Remit)" — outbox rows with status === "draft" belonging
 *      to the account that owns the open \Drafts mailbox. Clicking a row names
 *      the draft and navigates to the folder's compose route. Texts that only
 *      this tab has come first, until they are saved.
 *
 *   2. "On the server" — IMAP \Drafts thread rows already loaded for the
 *      mailbox. Clicking a row opens the normal reading pane (read-only;
 *      editing IMAP drafts in compose is a known follow-up gap).
 *
 * The rows are the mail list's comfortable row, under sticky section headers.
 *
 * Dedup note: Remit draft rows and IMAP \Drafts messages have no shared key
 * today (no IMAP APPEND-as-draft path exists). Both sections render without
 * client-side dedup; if appending Remit drafts into IMAP \Drafts ships in the
 * future the dedup key would be the RFC822 Message-ID header (issue #505).
 */
import { outboxOperationsListOutboxMessagesOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	ComfortableRowTextContent,
	cn,
	comfortableRowClass,
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	KeptResults,
	MessageListLoading,
	SearchingStatus,
	SenderAvatar,
	type ThreadRowData,
	type ThreadSection,
	useLongPress,
} from "@remit/ui";
import { FileText, Inbox, Trash } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";

import { useDeleteDraft } from "../../hooks/useDeleteDraft";
import { useDropNotices } from "../../hooks/useDropNotices";
import { useLayoutTier } from "../../hooks/useLayoutTier";
import {
	dropWaitingText,
	openWaitingTextNext,
	type WaitingText,
	waitingTexts,
} from "../../hooks/useSaveDraft";
import { groupDraftSections, waitingProblem } from "../../lib/drafts";
import { useMailContext } from "../../lib/mail-context";
import { watchOpenDrafts } from "../../lib/open-draft";
import {
	useCloseCompose,
	useComposeDraftId,
	useEditDraft,
	useIsComposing,
	useOpenCompose,
	useOpenThread,
} from "../../routing";
import { ListHeader } from "./ListHeader";

// ---------------------------------------------------------------------------
// Section header
// ---------------------------------------------------------------------------

const SectionHeader = ({ label, count }: { label: string; count: number }) => (
	<div className="sticky top-0 z-10 flex items-baseline justify-between px-4 py-1">
		<span className="text-xs font-semibold uppercase tracking-wider text-faint">
			{label}
		</span>
		<span className="text-xs text-faint tabular-nums">{count}</span>
	</div>
);

/** Holding a draft on a phone does nothing: it doesn't open, and no menu comes up. */
const useIgnoredLongPress = (isPhone: boolean) =>
	useLongPress({ onLongPress: () => undefined, disabled: !isPhone })
		.longPressProps;

const phoneRowClass = "select-none [-webkit-touch-callout:none]";

// ---------------------------------------------------------------------------
// Remit-draft row — opens compose for editing
// ---------------------------------------------------------------------------

interface RemitDraftRowProps {
	row: ThreadRowData;
	/** Why it can't be saved, in full: a finger can't hover over a cut-off line. */
	problem: string | undefined;
	isSelected: boolean;
	onOpen: (outboxMessageId: string) => void;
	onDelete: (outboxMessageId: string) => void;
	isDeleting: boolean;
	isPhone: boolean;
}

const RemitDraftRow = ({
	row,
	problem,
	isSelected,
	onOpen,
	onDelete,
	isDeleting,
	isPhone,
}: RemitDraftRowProps) => (
	<button
		type="button"
		{...useIgnoredLongPress(isPhone)}
		onClick={() => onOpen(row.id)}
		className={cn(
			"group",
			comfortableRowClass({ active: isSelected }),
			isPhone && phoneRowClass,
		)}
	>
		<FileText className="size-7 shrink-0 text-muted-foreground mt-0.5" />
		<span className="flex min-w-0 flex-1 flex-col">
			<ComfortableRowTextContent thread={row} />
			{problem && (
				<span className="text-xs text-muted-foreground wrap-anywhere">
					{problem}
				</span>
			)}
		</span>
		{/* It shows on hover, so a finger would hit it unseen. Some Samsung phones
		    claim to hover, so the pointer has to be fine as well. */}
		<div className="hidden items-center gap-1 shrink-0 [@media(hover:hover)_and_(pointer:fine)]:flex">
			<Button
				variant="ghost"
				size="icon-xs"
				onClick={(e) => {
					e.stopPropagation();
					// By the second click of a double press the next draft has moved up
					// under the pointer. A key press counts 0.
					if (e.detail > 1) return;
					onDelete(row.id);
				}}
				disabled={isDeleting}
				className="text-muted-foreground opacity-0 transition-colors group-hover:opacity-100 hover:text-destructive focus:opacity-100 disabled:pointer-events-auto disabled:opacity-0 group-hover:disabled:opacity-50"
				title="Delete draft"
			>
				<Trash className="size-3.5" />
			</Button>
		</div>
	</button>
);

// ---------------------------------------------------------------------------
// IMAP-draft row — opens reading pane (read-only)
// ---------------------------------------------------------------------------

interface ImapDraftRowProps {
	row: ThreadRowData;
	isSelected: boolean;
	onOpen: (messageId: string) => void;
	isPhone: boolean;
}

const ImapDraftRow = ({
	row,
	isSelected,
	onOpen,
	isPhone,
}: ImapDraftRowProps) => {
	const unread = !row.isRead;
	return (
		<button
			type="button"
			{...useIgnoredLongPress(isPhone)}
			onClick={() => onOpen(row.id)}
			className={cn(
				"group",
				comfortableRowClass({ active: isSelected }),
				isPhone && phoneRowClass,
			)}
		>
			{unread && (
				<span className="absolute left-1.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-primary" />
			)}
			<SenderAvatar name={row.fromName} />
			<ComfortableRowTextContent thread={row} />
		</button>
	);
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface DraftsViewProps {
	/** The accountId that owns this \Drafts mailbox. */
	accountId: string;
	/** The currently selected message id (reading pane). */
	selectedMessageId?: string;
	/** IMAP thread rows already loaded for the \Drafts mailbox. */
	imapThreads: RemitImapThreadMessageResponse[];
	/** Those rows are on their way. */
	isLoading: boolean;
	/** They answer the search before the one in the field. */
	stale: boolean;
	/** Mailbox display name (e.g. "Drafts"). */
	title: string;
	/** Total unread count for the header. */
	unreadCount?: number;
}

export function DraftsView({
	accountId,
	selectedMessageId,
	imapThreads,
	isLoading,
	stale,
	title,
	unreadCount,
}: DraftsViewProps) {
	const openDraftId = useComposeDraftId();
	const editDraft = useEditDraft();
	const isComposing = useIsComposing();
	const openCompose = useOpenCompose();
	const closeCompose = useCloseCompose();
	const openThread = useOpenThread();
	const tier = useLayoutTier();
	const isPhone = tier === "phone";
	const isDesktop = tier === "desktop";

	// Fetch the full outbox list — both sources are already fetched by the
	// client; this is a pure client-side composition (issue #505).
	const { data: outboxResponse } = useQuery(
		outboxOperationsListOutboxMessagesOptions(),
	);

	const waitingHere = useSyncExternalStore(watchOpenDrafts, () =>
		JSON.stringify(waitingTexts()),
	);
	const waiting = useMemo<WaitingText[]>(
		() => JSON.parse(waitingHere),
		[waitingHere],
	);

	const sections = useMemo<ThreadSection[]>(() => {
		return groupDraftSections({
			outboxMessages: outboxResponse?.items ?? [],
			waitingTexts: waiting,
			accountId,
			imapThreads,
		});
	}, [outboxResponse?.items, waiting, accountId, imapThreads]);

	const deleteDraft = useDeleteDraft();
	const dropNotices = useDropNotices();

	const handleRemitDraftOpen = async (id: string) => {
		const text = waiting.find(({ key }) => key === id);
		if (!text) editDraft(id);
		if (!text || text.isOpen || text.isSaving) return;
		// A new message that is open has the same address, so it goes first.
		if (isComposing) await closeCompose();
		openWaitingTextNext(id);
		openCompose();
	};

	const handleRemitDraftDelete = async (id: string) => {
		const text = waiting.find(({ key }) => key === id);
		if (text?.isSaving) return;
		if (text ? text.isOpen : id === openDraftId) await closeCompose();
		if (!text) {
			deleteDraft.mutate(id);
			return;
		}
		dropNotices({ id: undefined, keptUnder: id }, "save", "send");
		dropWaitingText(id);
	};

	const handleImapDraftOpen = (messageId: string) => {
		const threadId = imapThreads.find(
			(thread) => thread.messageId === messageId,
		)?.threadId;
		if (!threadId) return;
		openThread({ threadId, messageId });
	};

	const isEmpty = sections.length === 0;
	const { searchInput } = useMailContext();
	const isSearching = searchInput.trim() !== "" && (stale || isLoading);

	return (
		<section className="flex h-full w-full flex-col">
			<ListHeader title={title}>
				<SearchingStatus searching={isSearching} />
				{!isPhone && (unreadCount ?? 0) > 0 && (
					<span className="shrink-0 text-xs text-faint tabular-nums">
						{unreadCount} unread
					</span>
				)}
			</ListHeader>

			{/* Scrollable body */}
			<div
				className={cn(
					"flex-1 overflow-y-auto",
					// Nothing to scroll past the bar, so the message sits as high as in the
					// other empty folders.
					!isEmpty &&
						"pb-[var(--app-tab-bar,0px)] scroll-pb-[var(--app-tab-bar,0px)]",
				)}
			>
				{isEmpty && !isLoading && (
					<KeptResults stale={stale} className="h-full">
						<Empty className="h-full">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<Inbox />
								</EmptyMedia>
								<EmptyTitle>No drafts</EmptyTitle>
								{isDesktop && (
									<EmptyDescription>
										Messages you start composing will appear here.
									</EmptyDescription>
								)}
							</EmptyHeader>
						</Empty>
					</KeptResults>
				)}
				{sections.map((section) => (
					<KeptResults
						key={section.id}
						// The search leaves the drafts written here as they are.
						stale={stale && section.id === "imap-drafts"}
					>
						{section.label && (
							<SectionHeader
								label={section.label}
								count={section.threads.length}
							/>
						)}
						<div className="divide-y divide-border">
							{section.threads.map((thread) => {
								if (section.id === "remit-drafts") {
									const text = waiting.find(({ key }) => key === thread.id);
									return (
										<RemitDraftRow
											key={thread.id}
											row={thread}
											problem={text && waitingProblem(text)}
											isSelected={thread.id === openDraftId || !!text?.isOpen}
											onOpen={(id) => void handleRemitDraftOpen(id)}
											onDelete={(id) => void handleRemitDraftDelete(id)}
											isDeleting={deleteDraft.isPending}
											isPhone={isPhone}
										/>
									);
								}
								return (
									<ImapDraftRow
										key={thread.id}
										row={thread}
										isSelected={thread.id === selectedMessageId}
										onOpen={handleImapDraftOpen}
										isPhone={isPhone}
									/>
								);
							})}
						</div>
					</KeptResults>
				))}
				{isLoading && <MessageListLoading />}
			</div>
		</section>
	);
}
