/**
 * DraftsView — segmented Drafts folder view.
 *
 * Renders two labeled sections when the open mailbox is an account's IMAP
 * \Drafts special-use folder (issue #505):
 *
 *   1. "Not yet sent (Remit)" — outbox rows with status === "draft" belonging
 *      to the account that owns the open \Drafts mailbox. Clicking a row names
 *      the draft and navigates to the folder's compose route.
 *
 *   2. "On the server" — IMAP \Drafts thread rows already loaded for the
 *      mailbox. Clicking a row opens the normal reading pane (read-only;
 *      editing IMAP drafts in compose is a known follow-up gap).
 *
 * On a phone a long press ticks a draft, as in the other folders. Nothing acts on
 * ticked drafts yet: a delete would have to reach both the outbox and the folder.
 *
 * Dedup note: Remit draft rows and IMAP \Drafts messages have no shared key
 * today (no IMAP APPEND-as-draft path exists). Both sections render without
 * client-side dedup; if appending Remit drafts into IMAP \Drafts ships in the
 * future the dedup key would be the RFC822 Message-ID header (issue #505).
 */
import {
	outboxDetailOperationsDeleteOutboxMessageMutation,
	outboxOperationsListOutboxMessagesOptions,
	outboxOperationsListOutboxMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	ComfortableRowBody,
	cn,
	comfortableRowClass,
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	SelectionTopBar,
	type ThreadRowData,
	type ThreadSection,
	useLongPress,
	useSelection,
} from "@remit/ui";
import { FileText, Inbox, Trash } from "@remit/ui/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useMemo } from "react";

import { useLayoutTier } from "../../hooks/useLayoutTier";
import { groupDraftSections } from "../../lib/drafts";
import {
	useBackCloses,
	useComposeDraftId,
	useEditDraft,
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

// ---------------------------------------------------------------------------
// Row — opens the draft, or ticks it while drafts are being ticked
// ---------------------------------------------------------------------------

interface DraftTicks {
	isActive: boolean;
	isTicked: (id: string) => boolean;
	tick: (id: string) => void;
	toggle: (id: string) => void;
}

interface DraftRowProps {
	row: ThreadRowData;
	isOpen: boolean;
	onOpen: (id: string) => void;
	/** Stands in for the sender's avatar. */
	icon?: ReactNode;
	/** Absent where drafts can't be ticked, above a phone's width. */
	ticks?: DraftTicks;
	children?: ReactNode;
}

const DraftRow = ({
	row,
	isOpen,
	onOpen,
	icon,
	ticks,
	children,
}: DraftRowProps) => {
	const { longPressProps } = useLongPress({
		onLongPress: () => ticks?.tick(row.id),
		disabled: !ticks,
	});
	const isTicked = ticks?.isTicked(row.id) ?? false;
	return (
		<button
			type="button"
			{...longPressProps}
			aria-description={
				ticks && (isTicked ? "Deselect message" : "Select message")
			}
			onClick={() => (ticks?.isActive ? ticks.toggle(row.id) : onOpen(row.id))}
			className={cn(
				"group",
				comfortableRowClass({ active: isOpen }),
				isTicked && "tint [--c:var(--fabric-primary)]",
				// The phone's own menu and text selection would take the press.
				ticks && "select-none [-webkit-touch-callout:none]",
			)}
		>
			<ComfortableRowBody
				thread={row}
				icon={icon}
				selection={
					ticks && {
						checked: isTicked,
						alwaysVisible: ticks.isActive,
						onToggle: (event) => {
							event.preventDefault();
							event.stopPropagation();
							ticks.toggle(row.id);
						},
					}
				}
			/>
			{children}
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
	/** Mailbox display name (e.g. "Drafts"). */
	title: string;
	/** Total unread count for the header. */
	unreadCount?: number;
}

export function DraftsView({
	accountId,
	selectedMessageId,
	imapThreads,
	title,
	unreadCount,
}: DraftsViewProps) {
	const openDraftId = useComposeDraftId();
	const editDraft = useEditDraft();
	const openThread = useOpenThread();
	const queryClient = useQueryClient();
	const isPhone = useLayoutTier() === "phone";

	// Fetch the full outbox list — both sources are already fetched by the
	// client; this is a pure client-side composition (issue #505).
	const { data: outboxResponse } = useQuery(
		outboxOperationsListOutboxMessagesOptions(),
	);

	const sections = useMemo<ThreadSection[]>(() => {
		return groupDraftSections({
			outboxMessages: outboxResponse?.items ?? [],
			accountId,
			imapThreads,
		});
	}, [outboxResponse?.items, accountId, imapThreads]);

	const deleteMutation = useMutation({
		...outboxDetailOperationsDeleteOutboxMessageMutation(),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesQueryKey(),
			});
		},
	});

	const handleRemitDraftDelete = (outboxMessageId: string) => {
		deleteMutation.mutate({ path: { outboxMessageId } });
	};

	const handleImapDraftOpen = (messageId: string) => {
		const threadId = imapThreads.find(
			(thread) => thread.messageId === messageId,
		)?.threadId;
		if (!threadId) return;
		openThread({ threadId, messageId });
	};

	const isEmpty = sections.length === 0;

	const {
		selectedCount,
		isSelected,
		select,
		toggle,
		clearSelection,
		intersectWith,
	} = useSelection();
	const isTicking = isPhone && selectedCount > 0;
	const ticks = isPhone
		? { isActive: isTicking, isTicked: isSelected, tick: select, toggle }
		: undefined;
	useEffect(() => {
		intersectWith(
			sections.flatMap((section) => section.threads.map(({ id }) => id)),
		);
	}, [sections, intersectWith]);
	useBackCloses(isTicking, () => {
		clearSelection();
		return true;
	});

	return (
		<section className="flex h-full w-full flex-col">
			{isTicking ? (
				<SelectionTopBar
					title={title}
					count={selectedCount}
					onCancel={clearSelection}
				/>
			) : (
				<ListHeader title={title}>
					{!isPhone && (unreadCount ?? 0) > 0 && (
						<span className="shrink-0 text-xs text-faint tabular-nums">
							{unreadCount} unread
						</span>
					)}
				</ListHeader>
			)}

			{/* Scrollable body */}
			<div
				className={cn(
					"flex-1 overflow-y-auto",
					// Nothing to scroll past the bar, so the message sits as high as in the
					// other empty folders.
					!(isPhone && isEmpty) &&
						"pb-[var(--app-tab-bar,0px)] scroll-pb-[var(--app-tab-bar,0px)]",
				)}
			>
				{isEmpty ? (
					<Empty className="h-full">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<Inbox />
							</EmptyMedia>
							<EmptyTitle>No drafts</EmptyTitle>
							{!isPhone && (
								<EmptyDescription>
									Messages you start composing will appear here.
								</EmptyDescription>
							)}
						</EmptyHeader>
					</Empty>
				) : (
					sections.map((section) => (
						<div key={section.id}>
							{section.label && (
								<SectionHeader
									label={section.label}
									count={section.threads.length}
								/>
							)}
							<div className="divide-y divide-border">
								{section.threads.map((thread) => {
									if (section.id === "remit-drafts") {
										return (
											<DraftRow
												key={thread.id}
												row={thread}
												isOpen={thread.id === openDraftId}
												onOpen={editDraft}
												icon={
													<FileText className="size-7 shrink-0 text-muted-foreground mt-0.5" />
												}
												ticks={ticks}
											>
												{/* It shows on hover, so a finger would hit it unseen. */}
												{!isPhone && (
													<div className="flex items-center gap-1 shrink-0">
														<button
															type="button"
															onClick={(e) => {
																e.stopPropagation();
																handleRemitDraftDelete(thread.id);
															}}
															disabled={deleteMutation.isPending}
															className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-muted transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
															title="Delete draft"
														>
															<Trash className="size-3.5" />
														</button>
													</div>
												)}
											</DraftRow>
										);
									}
									return (
										<DraftRow
											key={thread.id}
											row={thread}
											isOpen={thread.id === selectedMessageId}
											onOpen={handleImapDraftOpen}
											ticks={ticks}
										/>
									);
								})}
							</div>
						</div>
					))
				)}
			</div>
		</section>
	);
}
