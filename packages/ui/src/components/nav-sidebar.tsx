import type { ReactNode } from "react";
import { useRef, useState } from "react";
import {
	Archive,
	BellOff,
	CalendarDays,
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
import type {
	AppShellProps,
	NavAccount,
	NavLabel,
	NavLinkComponent,
	NavMailbox,
	NavMailboxNote,
	NavMailboxRole,
} from "./app-shell-types.js";

/* ------------------------------------------------------------------ */
/* Pane 1: navigation sidebar                                         */
/* ------------------------------------------------------------------ */

/** Every interactive row and toggle in the sidebar's arrow-key group. */
const NAV_ITEM_SELECTOR = "button:not([disabled]), a[href]";

/** Visible keyboard-focus ring shared by every item in that group. */
const FOCUS_RING =
	"outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-muted";

function navItemClassName({
	active,
	dimmed,
	indent,
}: {
	active?: boolean;
	dimmed?: boolean;
	indent?: boolean;
}): string {
	return cn(
		"flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-dense transition-colors",
		FOCUS_RING,
		indent && "pl-7",
		active
			? "tint [--c:var(--fabric-accent)] font-medium"
			: "text-muted-foreground hover:bg-card hover:text-foreground",
		dimmed && "opacity-55",
	);
}

function NavItemInner({
	icon,
	label,
	count,
	active,
	failed,
}: {
	icon?: ReactNode;
	label: string;
	count?: number;
	active?: boolean;
	failed?: boolean;
}) {
	return (
		<>
			{icon && (
				<span className={cn("shrink-0", active ? "text-link" : "text-faint")}>
					{icon}
				</span>
			)}
			<span className="flex-1 truncate">{label}</span>
			{failed && (
				<CircleAlert
					className="size-3.5 shrink-0 text-destructive"
					aria-hidden="true"
				/>
			)}
			{count != null && count > 0 && (
				<span
					className={cn(
						"text-xs tabular-nums",
						active ? "text-link" : "text-faint",
					)}
				>
					{count}
				</span>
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
				"flex w-full cursor-not-allowed items-start gap-2 rounded-md px-2 py-1 text-dense text-faint",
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
	indent,
	navId,
	linkComponent,
	ariaLabel,
	title,
	note,
	onClick,
}: {
	icon?: ReactNode;
	label: string;
	count?: number;
	note?: NavMailboxNote;
	active?: boolean;
	dimmed?: boolean;
	indent?: boolean;
	navId?: string;
	linkComponent?: NavLinkComponent;
	ariaLabel?: string;
	title?: string;
	onClick?: () => void;
}) {
	if (note?.kind === "unavailable") {
		return (
			<UnavailableNavItem label={label} text={note.text} dimmed={dimmed} />
		);
	}
	const className = navItemClassName({ active, dimmed, indent });
	const inner = (
		<NavItemInner
			icon={icon}
			label={label}
			count={count}
			active={active}
			failed={note !== undefined}
		/>
	);
	const name = ariaLabel ?? label;
	const announced = note ? `${name} — ${note.text}` : name;
	const tooltip = note ? `${title ?? label} — ${note.text}` : title;

	if (navId && linkComponent) {
		return linkComponent({
			navId,
			className,
			ariaLabel: announced,
			title: tooltip,
			onClick,
			children: inner,
		});
	}

	return (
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
					"flex w-full items-center gap-1.5 px-2 pb-1 text-left text-xs transition-colors hover:text-foreground",
					FOCUS_RING,
					account.muted && "opacity-55",
				)}
			>
				{accountOpen ? (
					<ChevronDown className="size-3 shrink-0 text-faint" />
				) : (
					<ChevronRight className="size-3 shrink-0 text-faint" />
				)}
				<span className="truncate font-semibold uppercase tracking-wider text-faint">
					{account.label}
				</span>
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
											"mt-1 flex w-full items-center gap-1 px-2 py-1 text-left text-xs font-semibold uppercase tracking-wider text-faint transition-colors hover:text-foreground",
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

export interface NavSidebarProps
	extends Pick<
		AppShellProps,
		"accounts" | "selectedNavId" | "inboxUnseen" | "onSelectNav"
	> {
	/**
	 * "desktop" (default) wraps the nav in a full-height aside — the Pane 1
	 * column in the 4-pane shell. "drawer" renders the nav body only, letting
	 * the mobile Drawer panel be the outer container.
	 */
	variant?: "desktop" | "drawer";
	/**
	 * Renders each navigation entry as a real anchor (router `<Link>`). Omit to
	 * fall back to programmatic buttons (static stories / AppShell preview).
	 */
	linkComponent?: NavLinkComponent;
	/**
	 * The labels, listed under the unified inbox. Each is one entry across every
	 * account.
	 */
	labels?: NavLabel[];
	/**
	 * Whether the calendar destination sits under the unified inbox. Hidden by
	 * default so a host with no calendar route behind it does not offer an entry
	 * that leads nowhere.
	 */
	calendarNav?: "hidden" | "shown";
}

export function NavSidebar({
	accounts,
	selectedNavId,
	inboxUnseen,
	onSelectNav,
	variant = "desktop",
	linkComponent,
	labels = [],
	calendarNav = "hidden",
}: NavSidebarProps) {
	const containerRef = useRef<HTMLElement>(null);
	useRovingFocus({ containerRef, itemSelector: NAV_ITEM_SELECTOR });
	const isDrawer = variant === "drawer";

	const navBody = (
		<nav
			ref={isDrawer ? containerRef : undefined}
			className={
				isDrawer
					? "px-2 py-2 [&_a]:min-h-11 [&_a]:text-sm [&_button]:min-h-11 [&_button]:text-sm"
					: "flex-1 overflow-y-auto px-2 py-2"
			}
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

			{calendarNav === "shown" && (
				<NavItem
					navId="calendar"
					linkComponent={linkComponent}
					icon={<CalendarDays className="size-4" />}
					label="Calendar"
					ariaLabel="Calendar"
					active={selectedNavId === "calendar"}
					onClick={() => onSelectNav?.("calendar")}
				/>
			)}

			<NavItem
				navId="flagged"
				linkComponent={linkComponent}
				icon={<Star className="size-4" />}
				label="Starred"
				ariaLabel="Starred"
				active={selectedNavId === "flagged"}
				onClick={() => onSelectNav?.("flagged")}
			/>

			{accounts.length === 0 ? (
				<div className="px-2 py-4 text-center text-dense text-muted-foreground">
					No accounts configured
				</div>
			) : (
				accounts.map((account) => (
					<AccountNav
						key={account.id}
						account={account}
						selectedNavId={selectedNavId}
						onSelectNav={onSelectNav}
						linkComponent={linkComponent}
					/>
				))
			)}
		</nav>
	);

	if (isDrawer) return navBody;

	return (
		<aside ref={containerRef} className="flex h-full w-full flex-col bg-muted">
			{navBody}
		</aside>
	);
}
