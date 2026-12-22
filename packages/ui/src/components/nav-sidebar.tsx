import type { ReactNode } from "react";
import { useRef, useState } from "react";
import {
	Archive,
	BellOff,
	ChevronDown,
	ChevronRight,
	CircleAlert,
	CirclePause,
	FileText,
	Folder,
	Inbox,
	Lock,
	Mails,
	OctagonAlert,
	Send,
	Star,
	Trash,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	collapseFolderTree,
	type FolderTreeNode,
	folderAncestors,
	orderFolderNodes,
} from "../lib/folder-tree.js";
import { isLabelColorValue, labelDotClass } from "../lib/label-color.js";
import { useRovingFocus } from "../lib/roving-focus.js";
import { ACCOUNT_SERVICE_OFF_LABEL } from "./account-service-status.js";
import { useSidebarCollapsed } from "./app-shell.js";
import type {
	NavAccount,
	NavLabel,
	NavLinkComponent,
	NavMailbox,
	NavMailboxNote,
	NavMailboxRole,
} from "./app-shell-types.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip.js";

/* ------------------------------------------------------------------ */
/* The mail folders: under Mail in the sidebar, or in the phone sheet  */
/* ------------------------------------------------------------------ */

/** Every interactive row and toggle in the sidebar's arrow-key group. */
const NAV_ITEM_SELECTOR = "button:not([disabled]), a[href]";

/** Visible keyboard-focus ring shared by every item in that group. */
const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

function navItemClassName({
	active,
	dimmed,
	collapsed,
}: {
	active?: boolean;
	dimmed?: boolean;
	collapsed?: boolean;
}): string {
	return cn(
		"flex h-8 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm transition-colors",
		FOCUS_RING,
		collapsed && "justify-center px-0",
		active
			? "bg-card font-medium text-foreground shadow-xs"
			: "text-muted-foreground hover:bg-card/70 hover:text-foreground",
		dimmed && "opacity-55",
	);
}

function NavItemInner({
	icon,
	label,
	count,
	failed,
}: {
	icon: ReactNode;
	label: string;
	count?: number;
	failed?: boolean;
}) {
	if (useSidebarCollapsed())
		return (
			<>
				{icon}
				<span className="sr-only">{label}</span>
			</>
		);
	return (
		<>
			<span className="shrink-0">{icon}</span>
			<span className="flex-1 truncate">{label}</span>
			{failed && (
				<CircleAlert
					className="size-3.5 shrink-0 text-destructive"
					aria-hidden="true"
				/>
			)}
			{count != null && count > 0 && (
				<span className="text-xs text-faint tabular-nums">{count}</span>
			)}
		</>
	);
}

/**
 * A folder the mail server refuses to open. It is not a destination, so it is
 * neither a link nor in the arrow-key group, and its reason stays on screen
 * because a phone never shows a tooltip.
 */
function UnavailableNavItem({
	label,
	text,
	dimmed,
}: {
	label: string;
	text: string;
	dimmed?: boolean;
}) {
	return (
		<div
			role="note"
			aria-label={`${label} — ${text}`}
			className={cn(
				"flex w-full cursor-not-allowed items-start gap-2.5 rounded-md px-3 py-1.5 text-sm text-faint",
				dimmed && "opacity-55",
			)}
		>
			<Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<span className="min-w-0 flex-1">
				<span className="block truncate italic">{label}</span>
				<span className="block text-xs">{text}</span>
			</span>
		</div>
	);
}

/**
 * A navigation entry. Renders a real anchor through `linkComponent` when given a
 * `navId` (preserving middle-click / deep-link / link a11y); otherwise a button
 * with programmatic `onClick`. Non-navigational toggles never pass a navId.
 */
function NavItem({
	icon,
	label,
	count,
	active,
	dimmed,
	navId,
	linkComponent,
	ariaLabel,
	title,
	note,
	onClick,
}: {
	icon: ReactNode;
	label: string;
	count?: number;
	note?: NavMailboxNote;
	active?: boolean;
	dimmed?: boolean;
	navId?: string;
	linkComponent?: NavLinkComponent;
	ariaLabel?: string;
	title?: string;
	onClick?: () => void;
}) {
	const collapsed = useSidebarCollapsed();
	if (note?.kind === "unavailable") {
		return (
			<UnavailableNavItem label={label} text={note.text} dimmed={dimmed} />
		);
	}
	const className = navItemClassName({ active, dimmed, collapsed });
	const inner = (
		<NavItemInner
			icon={icon}
			label={label}
			count={count}
			failed={note !== undefined}
		/>
	);
	const name = ariaLabel ?? label;
	const announced = note ? `${name} — ${note.text}` : name;
	const tooltip = note ? `${title ?? label} — ${note.text}` : title;

	const item =
		navId && linkComponent ? (
			linkComponent({
				navId,
				className,
				ariaLabel: announced,
				title: collapsed ? undefined : tooltip,
				onClick,
				children: inner,
			})
		) : (
			<button
				type="button"
				onClick={onClick}
				className={className}
				aria-label={note ? announced : ariaLabel}
				title={tooltip}
			>
				{inner}
			</button>
		);
	if (!collapsed) return item;
	return (
		<Tooltip>
			<TooltipTrigger render={item} />
			<TooltipContent side="right">
				{count ? `${label} (${count} unread)` : label}
			</TooltipContent>
		</Tooltip>
	);
}

/* System mailboxes render in a fixed, scannable order; a mailbox with no `role`
   is a custom folder shown under a collapsible header. The role is the single
   detection result computed by the web-client adapter — the kit never parses
   raw IMAP SPECIAL-USE strings. Order matches the adapter's canonical priority
   (Inbox, Flagged, Drafts, Sent, Archive, All, Junk, Trash). */
const ROLE_ORDER: Record<NavMailboxRole, number> = {
	inbox: 0,
	flagged: 1,
	drafts: 2,
	sent: 3,
	archive: 4,
	all: 5,
	junk: 6,
	trash: 7,
};

function roleIcon(role: NavMailboxRole): ReactNode {
	switch (role) {
		case "inbox":
			return <Inbox className="size-4" />;
		case "flagged":
			return <Star className="size-4" />;
		case "drafts":
			return <FileText className="size-4" />;
		case "sent":
			return <Send className="size-4" />;
		case "archive":
			return <Archive className="size-4" />;
		case "all":
			return <Mails className="size-4" />;
		case "junk":
			return <OctagonAlert className="size-4" />;
		case "trash":
			return <Trash className="size-4" />;
	}
}

function labelIcon(color: string): ReactNode {
	const dotClass = isLabelColorValue(color)
		? labelDotClass[color]
		: labelDotClass.Default;
	return (
		<span className="flex size-4 items-center justify-center">
			<span className={cn("size-2.5 rounded-full", dotClass)} />
		</span>
	);
}

const hasRole = (mb: NavMailbox): mb is NavMailbox & { role: NavMailboxRole } =>
	mb.role != null;

const FOLDER_COLLAPSE_THRESHOLD = 8;

const FOLDER_OPEN_KEY = "remit.nav.folders.open.";
const ACCOUNT_OPEN_KEY = "remit.nav.account.open.";
const FOLDER_NODE_OPEN_KEY = "remit.nav.folder.open.";

/**
 * Read a persisted open/closed flag. `fallback` applies only when nothing is
 * stored yet. Both the account section and the custom-folders section default
 * open: the folders list is independently capped at FOLDER_COLLAPSE_THRESHOLD
 * with a "Show all", so an open section never pushes the system block far off
 * screen — making default-open the more discoverable choice.
 *
 * Exported for unit testing the persistence contract.
 */
export function readOpen(
	prefix: string,
	id: string,
	fallback: boolean,
): boolean {
	try {
		const stored = localStorage.getItem(prefix + id);
		if (stored === null) return fallback;
		return stored !== "0";
	} catch {
		return fallback;
	}
}

export function writeOpen(prefix: string, id: string, open: boolean): void {
	try {
		localStorage.setItem(prefix + id, open ? "1" : "0");
	} catch {
		// Without storage the choice lasts until the page reloads.
	}
}

export const NAV_FOLDER_OPEN_KEY = FOLDER_OPEN_KEY;
export const NAV_ACCOUNT_OPEN_KEY = ACCOUNT_OPEN_KEY;

function AccountNav({
	account,
	selectedNavId,
	onSelectNav,
	linkComponent,
}: {
	account: NavAccount;
	selectedNavId: string;
	onSelectNav?: (id: string) => void;
	linkComponent?: NavLinkComponent;
}) {
	const [accountOpen, setAccountOpen] = useState(() =>
		readOpen(ACCOUNT_OPEN_KEY, account.id, true),
	);
	const [foldersOpen, setFoldersOpen] = useState(() =>
		readOpen(FOLDER_OPEN_KEY, account.id, true),
	);
	const [showAllFolders, setShowAllFolders] = useState(false);
	const [folderOpen, setFolderOpen] = useState<Record<string, boolean>>({});

	const isFolderOpen = (id: string): boolean =>
		folderOpen[id] ?? readOpen(FOLDER_NODE_OPEN_KEY, id, true);

	const toggleFolder = (id: string) => {
		const next = !isFolderOpen(id);
		writeOpen(FOLDER_NODE_OPEN_KEY, id, next);
		setFolderOpen((open) => ({ ...open, [id]: next }));
	};

	const toggleAccount = () => {
		setAccountOpen((open) => {
			const next = !open;
			writeOpen(ACCOUNT_OPEN_KEY, account.id, next);
			return next;
		});
	};

	const toggleFolders = () => {
		setFoldersOpen((open) => {
			const next = !open;
			writeOpen(FOLDER_OPEN_KEY, account.id, next);
			return next;
		});
	};

	const system = account.mailboxes
		.filter(hasRole)
		.sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
	const folders = account.mailboxes.filter((mb) => !hasRole(mb));
	const delimiter = account.hierarchyDelimiter;
	const folderById = new Map(folders.map((mb) => [mb.id, mb]));
	const nodes: FolderTreeNode[] = folders.map((mb) => ({
		id: mb.id,
		label: mb.name,
		path: mb.fullPath ?? mb.name,
	}));
	const present = new Set(nodes.map((node) => node.path));
	const parents = new Set(
		nodes.flatMap((node) =>
			folderAncestors(node.path, delimiter).filter((path) => present.has(path)),
		),
	);
	const selected = nodes.find((node) => node.id === selectedNavId);
	const selectedAncestors = new Set(
		selected ? folderAncestors(selected.path, delimiter) : [],
	);
	const expanded = new Set(
		nodes
			.filter(
				(node) => selectedAncestors.has(node.path) || isFolderOpen(node.id),
			)
			.map((node) => node.path),
	);
	const rows = collapseFolderTree(
		orderFolderNodes(nodes, delimiter),
		expanded,
		delimiter,
	).flatMap((row) => {
		const mailbox = folderById.get(row.folder.id);
		return mailbox ? [{ ...row, mailbox }] : [];
	});
	const visibleRows =
		showAllFolders || rows.length <= FOLDER_COLLAPSE_THRESHOLD
			? rows
			: rows.slice(0, FOLDER_COLLAPSE_THRESHOLD);
	const hiddenCount = rows.length - visibleRows.length;

	const status = account.status ?? "ready";
	const mailOff =
		account.syncedServices !== undefined &&
		!account.syncedServices.includes("Mail");
	const isEmpty =
		status === "ready" && system.length === 0 && folders.length === 0;

	return (
		<div className="mt-3">
			<button
				type="button"
				onClick={toggleAccount}
				aria-expanded={accountOpen}
				className={cn(
					"flex w-full items-center gap-1.5 rounded-md px-3 py-1 text-left text-xs text-faint transition-colors hover:text-foreground",
					FOCUS_RING,
					account.muted && "opacity-55",
				)}
			>
				{accountOpen ? (
					<ChevronDown className="size-3 shrink-0 text-faint" />
				) : (
					<ChevronRight className="size-3 shrink-0 text-faint" />
				)}
				<span className="truncate font-label">{account.label}</span>
				{account.muted && (
					<>
						<BellOff className="size-3 shrink-0 text-faint" />
						<span className="text-xs text-faint">muted</span>
					</>
				)}
				{mailOff && (
					<>
						<CirclePause className="size-3 shrink-0 text-faint" />
						<span className="text-xs text-faint">
							{ACCOUNT_SERVICE_OFF_LABEL.Mail}
						</span>
					</>
				)}
			</button>

			{accountOpen && (
				<>
					{status === "loading" && (
						<div className="px-2 py-1 text-dense text-muted-foreground">
							Loading…
						</div>
					)}

					{status === "error" && (
						<div
							role="alert"
							className="mx-2 my-1 flex items-start gap-2 rounded-md border border-destructive/40 tint [--c:var(--fabric-bad)] px-2 py-1.5 text-dense"
						>
							<CircleAlert
								className="mt-0.5 size-4 shrink-0 text-destructive"
								aria-hidden="true"
							/>
							<div className="min-w-0 flex-1">
								<p className="font-medium text-destructive">
									Couldn't load mailboxes
								</p>
							</div>
							{account.onRetry && (
								<button
									type="button"
									onClick={account.onRetry}
									className="shrink-0 text-dense font-medium text-primary hover:underline"
								>
									Retry
								</button>
							)}
						</div>
					)}

					{isEmpty && (
						<div className="px-2 py-1 text-dense text-muted-foreground">
							No mailboxes
						</div>
					)}

					{status === "ready" && (
						<>
							{system.map((mb) => (
								<NavItem
									key={mb.id}
									navId={mb.id}
									linkComponent={linkComponent}
									icon={roleIcon(mb.role)}
									label={mb.name}
									ariaLabel={mb.name}
									title={mb.fullPath ?? mb.name}
									note={mb.note}
									count={mb.unseen}
									active={selectedNavId === mb.id}
									dimmed={account.muted}
									onClick={() => onSelectNav?.(mb.id)}
								/>
							))}

							{account.outboxPending !== undefined && (
								<NavItem
									navId="outbox"
									linkComponent={linkComponent}
									icon={<Send className="size-4" />}
									label="Outbox"
									ariaLabel="Outbox"
									count={
										account.outboxPending > 0
											? account.outboxPending
											: undefined
									}
									active={selectedNavId === "outbox"}
									dimmed={account.muted}
									onClick={() => onSelectNav?.("outbox")}
								/>
							)}

							{folders.length > 0 && (
								<>
									<button
										type="button"
										onClick={toggleFolders}
										aria-expanded={foldersOpen}
										className={cn(
											"mt-1 flex w-full items-center gap-1.5 rounded-md px-3 py-1 text-left text-xs font-label text-faint transition-colors hover:text-foreground",
											FOCUS_RING,
										)}
									>
										{foldersOpen ? (
											<ChevronDown className="size-3 shrink-0" />
										) : (
											<ChevronRight className="size-3 shrink-0" />
										)}
										<span className="flex-1">Folders</span>
										<span className="tabular-nums opacity-70">
											{folders.length}
										</span>
									</button>
									{foldersOpen && (
										<>
											{visibleRows.map(
												({ mailbox: mb, folder, depth, expanded: open }) => (
													<div
														key={mb.id}
														className="flex items-center"
														style={{ paddingLeft: `${depth * 0.75}rem` }}
													>
														{parents.has(folder.path) ? (
															<button
																type="button"
																onClick={() => toggleFolder(mb.id)}
																aria-expanded={open}
																aria-label={`${open ? "Collapse" : "Expand"} ${mb.name}`}
																className={cn(
																	"flex size-5 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:text-foreground",
																	FOCUS_RING,
																)}
															>
																{open ? (
																	<ChevronDown className="size-3" />
																) : (
																	<ChevronRight className="size-3" />
																)}
															</button>
														) : (
															<span className="size-5 shrink-0" />
														)}
														<div className="min-w-0 flex-1">
															<NavItem
																navId={mb.id}
																linkComponent={linkComponent}
																icon={<Folder className="size-4" />}
																label={mb.name}
																ariaLabel={mb.name}
																title={mb.fullPath ?? mb.name}
																note={mb.note}
																count={mb.unseen}
																active={selectedNavId === mb.id}
																dimmed={account.muted}
																onClick={() => onSelectNav?.(mb.id)}
															/>
														</div>
													</div>
												),
											)}
											{(hiddenCount > 0 || showAllFolders) &&
												rows.length > FOLDER_COLLAPSE_THRESHOLD && (
													<button
														type="button"
														onClick={() => setShowAllFolders((all) => !all)}
														className={cn(
															"ml-7 flex items-center px-2 py-1 text-xs font-medium text-primary transition-colors hover:underline",
															FOCUS_RING,
														)}
													>
														{showAllFolders
															? "Show less"
															: `Show all (${rows.length})`}
													</button>
												)}
										</>
									)}
								</>
							)}
						</>
					)}
				</>
			)}
		</div>
	);
}

export interface NavSidebarProps {
	accounts: NavAccount[];
	/** "inbox", "flagged", "outbox", a label's nav id or a mailbox id. */
	selectedNavId: string;
	inboxUnseen?: number;
	onSelectNav?: (id: string) => void;
	/** "drawer" grows every row to a thumb target, for the phone's sheet. */
	variant?: "desktop" | "drawer";
	/**
	 * Renders each navigation entry as a real anchor (router `<Link>`). Omit to
	 * fall back to programmatic buttons (static stories).
	 */
	linkComponent?: NavLinkComponent;
	/**
	 * The labels, listed under the unified inbox. Each is one entry across every
	 * account.
	 */
	labels?: NavLabel[];
}

/**
 * Every mail list a reader can open. In the sidebar's folded strip it keeps the
 * lists that span the accounts; the accounts' own folders need the names.
 */
export function NavSidebar({
	accounts,
	selectedNavId,
	inboxUnseen,
	onSelectNav,
	variant = "desktop",
	linkComponent,
	labels = [],
}: NavSidebarProps) {
	const collapsed = useSidebarCollapsed();
	const containerRef = useRef<HTMLElement>(null);
	useRovingFocus({ containerRef, itemSelector: NAV_ITEM_SELECTOR });

	return (
		<nav
			ref={containerRef}
			className={cn(
				"grid min-w-0 grid-cols-1 gap-0.5",
				variant === "desktop" && !collapsed && "pl-[2.125rem]",
				variant === "drawer" &&
					"[&_a]:h-auto [&_a]:min-h-11 [&_button]:min-h-11",
			)}
			aria-label="Mailboxes"
		>
			<NavItem
				navId="inbox"
				linkComponent={linkComponent}
				icon={<Inbox className="size-4" />}
				label="Unified inbox"
				ariaLabel="Unified inbox"
				count={inboxUnseen}
				active={selectedNavId === "inbox"}
				onClick={() => onSelectNav?.("inbox")}
			/>

			{labels.map((label) => (
				<NavItem
					key={label.id}
					navId={label.id}
					linkComponent={linkComponent}
					icon={labelIcon(label.color)}
					label={label.name}
					ariaLabel={label.name}
					count={label.unseen}
					active={selectedNavId === label.id}
					onClick={() => onSelectNav?.(label.id)}
				/>
			))}

			<NavItem
				navId="flagged"
				linkComponent={linkComponent}
				icon={<Star className="size-4" />}
				label="Starred"
				ariaLabel="Starred"
				active={selectedNavId === "flagged"}
				onClick={() => onSelectNav?.("flagged")}
			/>

			{!collapsed && accounts.length === 0 && (
				<div className="px-3 py-1.5 text-sm text-muted-foreground">
					No accounts configured
				</div>
			)}
			{!collapsed &&
				accounts.map((account) => (
					<AccountNav
						key={account.id}
						account={account}
						selectedNavId={selectedNavId}
						onSelectNav={onSelectNav}
						linkComponent={linkComponent}
					/>
				))}
		</nav>
	);
}
