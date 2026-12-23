import { useCallback, useState } from "react";
import {
	Bug,
	CalendarDays,
	Download,
	EllipsisVertical,
	Folder,
	LogOut,
	Search,
	Settings,
	SquarePen,
} from "../icons.js";
import type {
	ThreadData,
	ThreadMessageData,
	ThreadRowData,
} from "./app-shell-types.js";
import { ConfirmPrompt } from "./confirm-prompt.js";
import { DrawerRow } from "./drawer-row.js";
import type { EmailActionsProps } from "./email-actions.js";
import { MailRowSwipes } from "./mail-row-swipes.js";
import { ComfortableRow } from "./message-row.js";
import { PhoneBar } from "./phone-bar.js";
import { PhoneDrawer } from "./phone-drawer.js";
import {
	phoneAccounts,
	phoneLabels,
	phoneThread,
	phoneThreads,
} from "./phone-fixtures.js";
import { PhoneListHeader } from "./phone-list-header.js";
import { PhoneReadingHeader } from "./phone-reading-header.js";
import { ReadingBar } from "./reading-bar.js";
import { CollapsedMessage, ExpandedMessage } from "./reading-pane.js";
import { Button } from "./ui/button.js";
import { UndoLine } from "./undo-line.js";

const nothing = () => undefined;

const mailboxOf = (navId: string) =>
	phoneAccounts
		.flatMap((account) => account.mailboxes)
		.find((mailbox) => mailbox.id === navId);

const listOf = (navId: string): { title: string; unread: number } => {
	if (navId === "inbox") return { title: "Unified inbox", unread: 13 };
	if (navId === "flagged") return { title: "Starred", unread: 1 };
	if (navId === "outbox") return { title: "Outbox", unread: 0 };
	const place =
		phoneLabels.find((label) => label.id === navId) ?? mailboxOf(navId);
	return { title: place?.name ?? "", unread: place?.unseen ?? 0 };
};

const unreadIn = (threads: ThreadRowData[]) =>
	threads.filter((thread) => !thread.isRead).length;

/** Which swipes a list has. Drafts, Outbox and Trash have none. */
const swipesOf = (navId: string): { trash: boolean; archive: boolean } => {
	const role = mailboxOf(navId)?.role;
	return {
		trash: navId !== "outbox" && role !== "drafts" && role !== "trash",
		archive:
			navId === "inbox" ||
			(mailboxOf(navId) !== undefined && (!role || role === "inbox")),
	};
};

export interface PhoneDemoProps {
	/** Starts with the drawer open: the folders, or an open email's actions. */
	drawerOpen?: boolean;
	/** Starts in this list. */
	navId?: string;
	/** Starts with this email open. */
	mailId?: string;
}

/**
 * The phone view as one working screen, for the stories only. The app wires the
 * same parts to its routes and its mail.
 */
export function PhoneDemo({
	drawerOpen = false,
	navId: startNavId = "inbox",
	mailId,
}: PhoneDemoProps) {
	const [navId, setNavId] = useState(startNavId);
	const [foldersOpen, setFoldersOpen] = useState(drawerOpen && !mailId);
	const [threads, setThreads] = useState(phoneThreads);
	const [openId, setOpenId] = useState(mailId);
	const [done, setDone] = useState<{
		id: string;
		title: string;
		undo: () => void;
	}>();
	const { title, unread } = listOf(navId);
	const open = threads.find((thread) => thread.id === openId);

	const swipes = swipesOf(navId);
	const forget = useCallback(() => setDone(undefined), []);
	const moveTo = (id: string, folder: string) => {
		setThreads(threads.filter((thread) => thread.id !== id));
		setOpenId(undefined);
		setDone({
			id,
			title: `Moved to ${folder}`,
			undo: () => {
				setThreads(threads);
				setDone(undefined);
			},
		});
	};

	return (
		<div className="relative h-dvh overflow-hidden bg-background">
			{/* The list stays under an open email, so Back finds it where it was. */}
			<div className="flex h-full flex-col" inert={open !== undefined}>
				<PhoneListHeader
					title={title}
					unreadCount={unread - (unreadIn(phoneThreads) - unreadIn(threads))}
					onOpenFilter={nothing}
				/>
				<ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-28">
					{threads.map((thread) => (
						<li key={thread.id}>
							<MailRowSwipes
								onTrash={
									swipes.trash ? () => moveTo(thread.id, "Trash") : undefined
								}
								onArchive={
									swipes.archive
										? () => moveTo(thread.id, "Archive")
										: undefined
								}
							>
								<ComfortableRow
									thread={thread}
									onClick={() => setOpenId(thread.id)}
								/>
							</MailRowSwipes>
						</li>
					))}
				</ul>
				<PhoneBar
					label="Mail"
					notice={
						done && (
							<UndoLine
								key={done.id}
								title={done.title}
								onUndo={done.undo}
								onExpire={forget}
							/>
						)
					}
					tabs={[
						{
							label: "Folders",
							icon: Folder,
							current: true,
							opens: true,
							onClick: () => setFoldersOpen(true),
						},
						{ label: "Calendar", icon: CalendarDays, onClick: nothing },
						{ label: "Search", icon: Search, onClick: nothing },
					]}
					action={{ label: "New message", icon: SquarePen, onClick: nothing }}
					drawer={{
						title: "Folders",
						open: foldersOpen,
						onOpenChange: setFoldersOpen,
						actions: (
							<Button
								variant="ghost"
								size="icon"
								aria-label="Settings"
								className="size-11 [&_svg]:size-5"
							>
								<Settings />
							</Button>
						),
						children: (
							<PhoneDrawer
								accounts={phoneAccounts}
								labels={phoneLabels}
								selectedNavId={navId}
								inboxUnseen={13}
								onSelectNav={(id) => {
									setNavId(id);
									setFoldersOpen(false);
								}}
								footer={
									<>
										<DrawerRow icon={<Download />} label="Install remit" />
										<DrawerRow icon={<Bug />} label="Report a bug" />
										<DrawerRow icon={<LogOut />} label="Sign out" />
									</>
								}
							/>
						),
					}}
				/>
			</div>
			{open && (
				<OpenEmail
					key={open.id}
					row={open}
					thread={phoneThread(open)}
					role={mailboxOf(navId)?.role}
					moreOpen={drawerOpen}
					onBack={() => setOpenId(undefined)}
					onMoveTo={(folder) => moveTo(open.id, folder)}
					onErase={() => {
						setThreads(threads.filter((thread) => thread.id !== open.id));
						setOpenId(undefined);
					}}
				/>
			)}
		</div>
	);
}

function OpenEmail({
	row,
	thread,
	role,
	moreOpen: startMoreOpen,
	onBack,
	onMoveTo,
	onErase,
}: {
	row: ThreadRowData;
	thread: ThreadData;
	role?: string;
	moreOpen: boolean;
	onBack: () => void;
	onMoveTo: (folder: string) => void;
	onErase: () => void;
}) {
	const newest = thread.messages.at(-1) as ThreadMessageData;
	const [expanded, setExpanded] = useState(
		() =>
			new Set(
				thread.messages
					.filter((message) => message.expanded)
					.map((message) => message.id),
			),
	);
	const [starred, setStarred] = useState(row.starred ?? false);
	const [moreOpen, setMoreOpen] = useState(startMoreOpen);
	const [about, setAbout] = useState(newest);
	const [asking, setAsking] = useState(false);
	const inTrash = role === "trash";
	const openMore = (message: ThreadMessageData) => {
		setAbout(message);
		setMoreOpen(true);
	};
	const toggle = (id: string) =>
		setExpanded((all) => {
			const next = new Set(all);
			if (!next.delete(id)) next.add(id);
			return next;
		});
	const close = () => setMoreOpen(false);
	// The bar already holds these four for the newest email.
	const own: EmailActionsProps =
		about.id === newest.id
			? {}
			: { onReply: close, onArchive: close, onMove: close, onTrash: close };

	return (
		<article className="absolute inset-0 z-20 flex flex-col bg-background">
			<PhoneReadingHeader subject={thread.subject} onBack={onBack} />
			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-28">
				{[...thread.messages].reverse().map((message) =>
					expanded.has(message.id) ? (
						<ExpandedMessage
							key={message.id}
							message={message}
							onHeaderClick={
								thread.messages.length > 1
									? () => toggle(message.id)
									: undefined
							}
							actionMenu={
								thread.messages.length > 1 && (
									<Button
										variant="ghost"
										size="icon"
										aria-label={`More for the email from ${message.fromName}`}
										aria-haspopup="dialog"
										onClick={() => openMore(message)}
										className="-mt-1.5 -mr-1 size-11 text-muted-foreground [&_svg]:size-5"
									>
										<EllipsisVertical />
									</Button>
								)
							}
						/>
					) : (
						<CollapsedMessage
							key={message.id}
							message={message}
							onClick={() => toggle(message.id)}
						/>
					),
				)}
			</div>
			<ReadingBar
				from={about.fromName}
				onTrash={() => (inTrash ? setAsking(true) : onMoveTo("Trash"))}
				inTrash={inTrash}
				onArchive={() => onMoveTo("Archive")}
				archiveOff={role === "archive" ? "Archived" : undefined}
				onMove={nothing}
				onReply={nothing}
				moreOpen={moreOpen}
				onMoreOpenChange={(next) => (next ? openMore(newest) : close())}
				more={{
					...own,
					onReplyAll: close,
					onForward: close,
					starred,
					onToggleStar: () => {
						setStarred((on) => !on);
						close();
					},
					read: true,
					onToggleRead: onBack,
					onLabel: close,
					inSpam: role === "junk",
					onToggleSpam: () => onMoveTo("Spam"),
					onDetails: close,
					onToggleTrusted: close,
					onToggleRaw: close,
				}}
			/>
			<ConfirmPrompt
				isOpen={asking}
				title="Delete this message for good?"
				description="This cannot be undone."
				confirmLabel="Delete"
				destructive
				onConfirm={onErase}
				onCancel={() => setAsking(false)}
			/>
		</article>
	);
}
