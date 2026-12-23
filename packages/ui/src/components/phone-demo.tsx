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
	NavAccount,
	ThreadData,
	ThreadMessageData,
	ThreadRowData,
} from "./app-shell-types.js";
import { ConfirmPrompt } from "./confirm-prompt.js";
import { DrawerRow } from "./drawer-row.js";
import type { EmailActionsProps } from "./email-actions.js";
import { MailRowSwipes } from "./mail-row-swipes.js";
import { ComfortableRow } from "./message-row.js";
import type { MoveDestination } from "./move-drawer.js";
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
import { PhoneSearch } from "./phone-search.js";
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

/** The account's folders, without the two that only hold what the user wrote. */
const destinationsOf = (
	accountId: string | undefined,
	navId: string,
): MoveDestination[] =>
	(phoneAccounts.find((account) => account.id === accountId)?.mailboxes ?? [])
		.filter(({ role }) => role !== "drafts" && role !== "sent")
		.map(({ id, name, role, fullPath }) => ({
			id,
			label: name,
			path: fullPath ?? name,
			role,
			isCurrent: id === navId || (navId === "inbox" && role === "inbox"),
		}));

const found = (threads: ThreadRowData[], query: string) => ({
	id: "found",
	label: "Emails",
	results: threads
		.filter((thread) =>
			`${thread.fromName} ${thread.subject} ${thread.snippet}`
				.toLowerCase()
				.includes(query.trim().toLowerCase()),
		)
		.map((thread) => ({
			id: thread.id,
			sender: thread.fromName,
			subject: thread.subject,
			snippet: thread.snippet,
			date: thread.timeLabel,
			unread: !thread.isRead,
			flagged: thread.starred,
			folder: { name: "Inbox", role: "inbox" as const },
		})),
});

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
	/** The folders have not arrived, or could not be read. */
	folders?: NavAccount["status"];
	/** Starts with the open email's folders to move to. */
	moving?: boolean;
	/** Starts in search, with this typed. */
	query?: string;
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
	folders,
	moving = false,
	query: startQuery,
	navId: startNavId = "inbox",
	mailId,
}: PhoneDemoProps) {
	const [navId, setNavId] = useState(startNavId);
	const [foldersOpen, setFoldersOpen] = useState(drawerOpen && !mailId);
	const [threads, setThreads] = useState(phoneThreads);
	const [openId, setOpenId] = useState(mailId);
	const [query, setQuery] = useState(startQuery);
	const [done, setDone] = useState<{
		id: string;
		title: string;
		undo: () => void;
	}>();
	const { title, unread } = listOf(navId);
	const open = threads.find((thread) => thread.id === openId);

	const swipes = swipesOf(navId);
	const accounts = folders
		? phoneAccounts.map((account) => ({
				...account,
				status: folders,
				mailboxes: [],
				onRetry: nothing,
			}))
		: phoneAccounts;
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

	const bar = (
		<PhoneBar
			label="Main"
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
					label: "Mail",
					icon: Folder,
					current: query === undefined,
					opens: true,
					onClick: () => setFoldersOpen(true),
				},
				{ label: "Calendar", icon: CalendarDays, onClick: nothing },
				{
					label: "Search",
					icon: Search,
					current: query !== undefined,
					onClick: () => setQuery(query ?? ""),
				},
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
						accounts={accounts}
						labels={phoneLabels}
						selectedNavId={navId}
						inboxUnseen={13}
						onSelectNav={(id) => {
							setNavId(id);
							setQuery(undefined);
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
	);

	return (
		<div className="relative h-dvh overflow-hidden bg-background">
			{/* The list stays under an open email, so Back finds it where it was. */}
			<div
				className="flex h-full flex-col"
				inert={open !== undefined || query !== undefined}
			>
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
				{query === undefined && bar}
			</div>
			{query !== undefined && (
				<div className="absolute inset-0 z-20" inert={open !== undefined}>
					<PhoneSearch
						value={query}
						onChange={setQuery}
						onBack={() => setQuery(undefined)}
						recentSearches={["seed swap", "from: Print shop", "booklet"]}
						onPickRecent={setQuery}
						sections={[found(threads, query)]}
						onSelectResult={(result) => setOpenId(result.id)}
					>
						{bar}
					</PhoneSearch>
				</div>
			)}
			{open && (
				<OpenEmail
					key={open.id}
					row={open}
					thread={phoneThread(open)}
					role={mailboxOf(navId)?.role}
					startDrawer={moving ? "move" : drawerOpen ? "more" : undefined}
					folders={destinationsOf(open.accountId, navId)}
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
	startDrawer,
	folders,
	onBack,
	onMoveTo,
	onErase,
}: {
	row: ThreadRowData;
	thread: ThreadData;
	role?: string;
	startDrawer?: "more" | "move";
	folders: MoveDestination[];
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
	const [drawer, setDrawer] = useState(startDrawer);
	const [about, setAbout] = useState(newest);
	const [asking, setAsking] = useState(false);
	const inTrash = role === "trash";
	const openMore = (message: ThreadMessageData) => {
		setAbout(message);
		setDrawer("more");
	};
	const toggle = (id: string) =>
		setExpanded((all) => {
			const next = new Set(all);
			if (!next.delete(id)) next.add(id);
			return next;
		});
	const close = () => setDrawer(undefined);
	const move = () => setDrawer("move");
	// The bar already holds these four for the newest email.
	const own: EmailActionsProps =
		about.id === newest.id
			? {}
			: { onReply: close, onArchive: close, onMove: move, onTrash: close };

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
				onReply={nothing}
				drawer={drawer}
				account={phoneAccounts.find(({ id }) => id === row.accountId)?.label}
				onDrawerChange={(next) => {
					setAbout(newest);
					setDrawer(next);
				}}
				move={{
					folders,
					onMove: (id) =>
						onMoveTo(folders.find((folder) => folder.id === id)?.label ?? id),
					onCreateFolder: async (name) => ({
						id: name,
						label: name,
						path: name,
					}),
				}}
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
