import { type ReactNode, useState } from "react";
import {
	BellOff,
	ChevronDown,
	ChevronRight,
	Clock,
	Folder,
	Inbox,
	Star,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import {
	collapseFolderTree,
	type FolderTreeNode,
	orderFolderNodes,
} from "../lib/folder-tree.js";
import { isLabelColorValue, labelDotClass } from "../lib/label-color.js";
import type {
	NavAccount,
	NavLabel,
	NavLinkComponent,
	NavMailbox,
} from "./app-shell-types.js";
import { DrawerRow } from "./drawer-row.js";
import { FailureAlert } from "./failure-alert.js";
import { ROLE_ORDER, roleIcon } from "./nav-sidebar.js";

export interface PhoneDrawerProps {
	accounts: NavAccount[];
	labels: NavLabel[];
	/** "inbox", "flagged", "outbox", a label's nav id or a mailbox id. */
	selectedNavId: string;
	/** Unread in the unified inbox. */
	inboxUnseen?: number;
	/** The account whose folders show while the list spans every account. */
	defaultAccountId?: string;
	onSelectNav?: (id: string) => void;
	linkComponent?: NavLinkComponent;
	/** What comes last: installing, the bug report and signing out. */
	footer?: ReactNode;
}

interface GoTo {
	selectedNavId: string;
	onSelectNav?: (id: string) => void;
	linkComponent?: NavLinkComponent;
}

const isInbox = (mailbox: NavMailbox) => mailbox.role === "inbox";

function MailboxRow({
	mailbox,
	depth,
	detail,
	selectedNavId,
	onSelectNav,
	linkComponent,
}: GoTo & { mailbox: NavMailbox; depth?: number; detail?: string }) {
	const { id, name, role, unseen, note } = mailbox;
	const failure = note?.kind === "failure" ? note.text : undefined;
	return (
		<DrawerRow
			icon={role ? roleIcon(role) : <Folder />}
			label={name}
			detail={[detail, failure].filter(Boolean).join(" · ")}
			count={unseen}
			depth={depth}
			current={selectedNavId === id}
			unavailable={note?.kind === "unavailable" ? note.text : undefined}
			navId={id}
			linkComponent={linkComponent}
			onClick={() => onSelectNav?.(id)}
		/>
	);
}

/** Every folder of one account, nested as on the server. Its Inbox is above. */
function AccountFolders({ account, ...goTo }: GoTo & { account: NavAccount }) {
	const { status = "ready", mailboxes, hierarchyDelimiter } = account;
	if (status === "loading")
		return (
			<p className="px-3 py-3 text-sm text-muted-foreground">
				Loading folders…
			</p>
		);
	if (status === "error")
		return (
			<FailureAlert
				className="my-2"
				title="Couldn't load the folders"
				onRetry={account.onRetry}
			/>
		);
	const byId = new Map(mailboxes.map((mailbox) => [mailbox.id, mailbox]));
	const system = mailboxes
		.flatMap((mailbox) =>
			mailbox.role && !isInbox(mailbox)
				? [{ ...mailbox, role: mailbox.role }]
				: [],
		)
		.sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
	const nodes: FolderTreeNode[] = mailboxes
		.filter((mailbox) => !mailbox.role)
		.map(({ id, name, fullPath }) => ({
			id,
			label: name,
			path: fullPath ?? name,
		}));
	const everyPath = new Set(nodes.map((node) => node.path));
	const rows = collapseFolderTree(
		orderFolderNodes(nodes, hierarchyDelimiter),
		everyPath,
		hierarchyDelimiter,
	);
	return (
		<>
			{system.map((mailbox) => (
				<MailboxRow key={mailbox.id} mailbox={mailbox} {...goTo} />
			))}
			{account.outboxPending !== undefined && (
				<DrawerRow
					icon={<Clock />}
					label="Outbox"
					count={account.outboxPending}
					current={goTo.selectedNavId === "outbox"}
					navId="outbox"
					linkComponent={goTo.linkComponent}
					onClick={() => goTo.onSelectNav?.("outbox")}
				/>
			)}
			{rows.map(({ folder, depth }) => {
				const mailbox = byId.get(folder.id);
				return (
					mailbox && (
						<MailboxRow
							key={folder.id}
							mailbox={mailbox}
							depth={depth}
							{...goTo}
						/>
					)
				);
			})}
		</>
	);
}

function Account({
	account,
	open,
	onToggle,
	...goTo
}: GoTo & { account: NavAccount; open: boolean; onToggle: () => void }) {
	const Chevron = open ? ChevronDown : ChevronRight;
	return (
		<section aria-label={account.label}>
			<h3>
				<button
					type="button"
					aria-expanded={open}
					onClick={onToggle}
					className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted"
				>
					<Chevron className="size-5 shrink-0" aria-hidden="true" />
					<span className="min-w-0 flex-1 truncate">{account.label}</span>
					{account.muted && (
						<>
							<BellOff className="size-4 shrink-0" aria-hidden="true" />
							<span className="shrink-0">muted</span>
						</>
					)}
				</button>
			</h3>
			{open && <AccountFolders account={account} {...goTo} />}
		</section>
	);
}

function LabelChips({
	labels,
	selectedNavId,
	onSelectNav,
	linkComponent,
}: GoTo & { labels: NavLabel[] }) {
	return (
		<section aria-label="Labels" className="pt-2 pb-3">
			<h3 className="px-3 pt-1 pb-2 text-sm text-muted-foreground">Labels</h3>
			<div className="flex flex-wrap gap-2 px-3">
				{labels.map(({ id, name, color, unseen }) => {
					const current = selectedNavId === id;
					const unread = unseen !== undefined && unseen > 0;
					const className = cn(
						// 36px to see and, with the gap, 44px to hit.
						"relative inline-flex h-9 max-w-full items-center gap-2 rounded-full px-3 text-sm outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring",
						current
							? "tint font-medium [--c:var(--fabric-accent)]"
							: "bg-secondary text-secondary-foreground active:bg-accent",
					);
					const ariaLabel = unread ? `${name}, ${unseen} unread` : name;
					const body = (
						<>
							<span
								aria-hidden="true"
								className={cn(
									"size-2.5 shrink-0 rounded-full",
									labelDotClass[isLabelColorValue(color) ? color : "Default"],
								)}
							/>
							<span className="truncate">{name}</span>
							{unread && (
								<span className="text-muted-foreground tabular-nums">
									{unseen}
								</span>
							)}
						</>
					);
					return linkComponent ? (
						<span key={id} className="contents">
							{linkComponent({
								navId: id,
								className,
								ariaLabel,
								onClick: () => onSelectNav?.(id),
								children: body,
							})}
						</span>
					) : (
						<button
							key={id}
							type="button"
							aria-label={ariaLabel}
							aria-current={current ? "page" : undefined}
							onClick={() => onSelectNav?.(id)}
							className={className}
						>
							{body}
						</button>
					);
				})}
			</div>
		</section>
	);
}

/**
 * Every mail list a reader can open, as the phone's bottom drawer shows it. What
 * is opened most comes first: the unified inbox, each account's Inbox, Starred
 * and the labels. Then come the accounts: one row each, and last the one the
 * reader is in, open with every folder. Opening another closes it.
 */
export function PhoneDrawer({
	accounts,
	labels,
	selectedNavId,
	inboxUnseen,
	defaultAccountId,
	onSelectNav,
	linkComponent,
	footer,
}: PhoneDrawerProps) {
	const goTo = { selectedNavId, onSelectNav, linkComponent };
	const current = accounts.find((account) =>
		account.mailboxes.some((mailbox) => mailbox.id === selectedNavId),
	);
	// Until the reader opens or closes one it follows the list they are in, which a
	// reload names before its accounts and folders have arrived.
	const [picked, setPicked] = useState<{ id: string | undefined }>();
	const openAccountId = picked
		? picked.id
		: (current?.id ?? defaultAccountId ?? accounts[0]?.id);
	// The open account comes last, so the other names stay together above its long
	// list, and opening another one hardly moves the name that was tapped.
	const ordered = [
		...accounts.filter((account) => account.id !== openAccountId),
		...accounts.filter((account) => account.id === openAccountId),
	];
	return (
		<nav aria-label="Folders and labels">
			<DrawerRow
				icon={<Inbox />}
				label="Unified inbox"
				count={inboxUnseen}
				current={selectedNavId === "inbox"}
				navId="inbox"
				linkComponent={linkComponent}
				onClick={() => onSelectNav?.("inbox")}
			/>
			{accounts.flatMap((account) =>
				account.mailboxes
					.filter(isInbox)
					.map((mailbox) => (
						<MailboxRow
							key={mailbox.id}
							mailbox={mailbox}
							detail={account.label}
							{...goTo}
						/>
					)),
			)}
			<DrawerRow
				icon={<Star />}
				label="Starred"
				current={selectedNavId === "flagged"}
				navId="flagged"
				linkComponent={linkComponent}
				onClick={() => onSelectNav?.("flagged")}
			/>
			{labels.length > 0 && <LabelChips labels={labels} {...goTo} />}
			{ordered.map((account) => (
				<Account
					key={account.id}
					account={account}
					open={account.id === openAccountId}
					onToggle={() =>
						setPicked({
							id: account.id === openAccountId ? undefined : account.id,
						})
					}
					{...goTo}
				/>
			))}
			{footer && <div className="pt-6">{footer}</div>}
		</nav>
	);
}
