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
import { isLabelColorValue, labelDotClass } from "../lib/label-color.js";
import type {
	NavAccount,
	NavLabel,
	NavLinkComponent,
	NavMailbox,
} from "./app-shell-types.js";
import { DrawerRow, drawerChipClass } from "./drawer-row.js";
import { FailureAlert } from "./failure-alert.js";
import {
	readOpen,
	roleIcon,
	splitMailboxes,
	writeOpen,
} from "./nav-sidebar.js";

export interface PhoneDrawerProps {
	accounts: NavAccount[];
	labels: NavLabel[];
	/** "inbox", "flagged", "outbox", a label's nav id or a mailbox id. */
	selectedNavId: string;
	/** Unread in the unified inbox. */
	inboxUnseen?: number;
	/** The mails in the Outbox that need a look. */
	outboxToCheck?: number;
	/** The account whose folders show while the list spans every account. */
	defaultAccountId?: string;
	onSelectNav?: (id: string) => void;
	linkComponent?: NavLinkComponent;
	/** What comes last: the offer to install. */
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
	const { status = "ready" } = account;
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
	const { system, nodes, treeRows } = splitMailboxes(account);
	const everyPath = new Set(nodes.map(({ path }) => path));
	return (
		<>
			{system
				.filter((mailbox) => !isInbox(mailbox))
				.map((mailbox) => (
					<MailboxRow key={mailbox.id} mailbox={mailbox} {...goTo} />
				))}
			{treeRows(everyPath).map(({ mailbox, depth }) => (
				<MailboxRow
					key={mailbox.id}
					mailbox={mailbox}
					depth={depth}
					{...goTo}
				/>
			))}
		</>
	);
}

/** The row that opens and folds what stands under it. */
function FoldRow({
	open,
	onToggle,
	current = false,
	children,
}: {
	open: boolean;
	onToggle: () => void;
	/** The reader is in one of the places that the folded row hides. */
	current?: boolean;
	children: ReactNode;
}) {
	const Chevron = open ? ChevronDown : ChevronRight;
	return (
		<h3>
			<button
				type="button"
				aria-expanded={open}
				onClick={onToggle}
				aria-current={current || undefined}
				className={cn(
					"flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
					current
						? "tint font-medium [--c:var(--fabric-accent)]"
						: "text-muted-foreground active:bg-muted",
				)}
			>
				<Chevron className="size-5 shrink-0" aria-hidden="true" />
				{children}
			</button>
		</h3>
	);
}

function Account({
	account,
	open,
	onToggle,
	...goTo
}: GoTo & { account: NavAccount; open: boolean; onToggle: () => void }) {
	return (
		<section aria-label={account.label}>
			<FoldRow open={open} onToggle={onToggle}>
				<span className="min-w-0 flex-1 truncate">{account.label}</span>
				{account.muted && (
					<>
						<BellOff className="size-4 shrink-0" aria-hidden="true" />
						<span className="shrink-0">muted</span>
					</>
				)}
			</FoldRow>
			{open && <AccountFolders account={account} {...goTo} />}
		</section>
	);
}

const LABELS_OPEN_KEY = "remit.nav.drawer.";

/** Every label behind one row, which this device keeps as the reader left it. */
function LabelChips({
	labels,
	selectedNavId,
	onSelectNav,
	linkComponent,
}: GoTo & { labels: NavLabel[] }) {
	const [open, setOpen] = useState(() =>
		readOpen(LABELS_OPEN_KEY, "labels", false),
	);
	return (
		<section aria-label="Labels">
			<FoldRow
				open={open}
				current={!open && labels.some(({ id }) => id === selectedNavId)}
				onToggle={() => {
					setOpen(!open);
					writeOpen(LABELS_OPEN_KEY, "labels", !open);
				}}
			>
				Labels
			</FoldRow>
			{open && (
				<div className="flex flex-wrap gap-2 px-3 pb-3">
					{labels.map(({ id, name, color, unseen }) => {
						const current = selectedNavId === id;
						const unread = unseen !== undefined && unseen > 0;
						const className = drawerChipClass(current);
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
			)}
		</section>
	);
}

/**
 * Every mail list a reader can open, as the phone's bottom drawer shows it. What
 * is opened most comes first: the unified inbox, each account's Inbox, Starred,
 * the Outbox and one row for the labels. Then come the accounts: one row each, and last the one the
 * reader is in, open with every folder. Opening another closes it.
 */
export function PhoneDrawer({
	accounts,
	labels,
	selectedNavId,
	inboxUnseen,
	outboxToCheck,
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
			<DrawerRow
				icon={<Clock />}
				label="Outbox"
				count={outboxToCheck}
				countWord="to check"
				current={selectedNavId === "outbox"}
				navId="outbox"
				linkComponent={linkComponent}
				onClick={() => onSelectNav?.("outbox")}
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
