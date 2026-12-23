import type { ReactElement, ReactNode } from "react";
import type { ThreadCategory } from "../category-presentation.js";
import type { AccountService } from "./account-service-choice.js";
import type { ResultFolder } from "./folder-role.js";
import type { SenderTrustLevel } from "./intelligence-panel.js";
import type { RowSettlement } from "./message-settlement.js";

/**
 * System-folder role for a sidebar mailbox, resolved by the web-client adapter —
 * the single detection path (see `mailbox-order.ts`). Absent = a custom user
 * folder. The kit pins, orders, and icons system folders purely by this role and
 * never inspects raw IMAP SPECIAL-USE strings itself. "inbox" is included even
 * though INBOX carries no SPECIAL-USE attribute (it is matched by name).
 */
export type NavMailboxRole =
	| "inbox"
	| "flagged"
	| "drafts"
	| "sent"
	| "archive"
	| "all"
	| "junk"
	| "trash";

export interface NavMailbox {
	id: string;
	name: string;
	unseen?: number;
	/** System-folder role (adapter-computed). Absent = a custom user folder. */
	role?: NavMailboxRole;
	/**
	 * Full mailbox path, surfaced as the row's `title` tooltip so a truncated or
	 * localized leaf name still reveals where it lives. Defaults to `name`.
	 */
	fullPath?: string;
	/** What is wrong with the folder, in words, when anything is. */
	note?: NavMailboxNote;
}

/**
 * `failure`: the last change to the folder failed; the folder still opens.
 * `unavailable`: the mail server refuses to open the folder, so it does not
 * open here either.
 */
export interface NavMailboxNote {
	kind: "failure" | "unavailable";
	text: string;
}

/**
 * A label, shown once whatever the number of accounts: one entry that lists the
 * label's folder in every account.
 */
export interface NavLabel {
	/** The nav id the entry links to and is selected by. */
	id: string;
	name: string;
	/** The label's color name; a value the kit has no swatch for renders as Default. */
	color: string;
	unseen?: number;
}

/** Per-account mailbox-load status, so the nav can show loading/error inline. */
export type NavAccountStatus = "loading" | "error" | "ready";

export interface NavAccount {
	id: string;
	label: string;
	email: string;
	/** Muted: excluded from unified views, still syncing. Rendered dimmed. */
	muted?: boolean;
	/**
	 * Services this account syncs. Absent is the account that syncs mail, which
	 * is every IMAP account. An account without `Mail` keeps its place in the
	 * nav with every mailbox it already synced, labelled rather than dropped.
	 */
	syncedServices?: AccountService[];
	hierarchyDelimiter: string;
	mailboxes: NavMailbox[];
	/**
	 * Number of outbox messages pending send. When provided, an Outbox entry
	 * appears below the system mailbox list for this account.
	 */
	outboxPending?: number;
	/**
	 * Mailbox-load status. "ready" (default) renders the mailbox list; "loading"
	 * shows a placeholder; "error" shows a retry affordance via `onRetry`.
	 */
	status?: NavAccountStatus;
	/** Retry handler for the error state. */
	onRetry?: () => void;
}

/**
 * Renders a navigation entry as a real anchor so middle-click / open-in-new-tab
 * / deep-linking / screen-reader link semantics all work. The web-client passes
 * a router `<Link>` builder; when omitted, NavItem falls back to a button with
 * programmatic `onSelectNav` (used by static stories / the AppShell preview).
 */
export interface NavLinkRenderProps {
	/** The nav id this entry targets ("inbox", "outbox", or a mailbox id). */
	navId: string;
	className: string;
	ariaLabel?: string;
	title?: string;
	children: ReactNode;
	onClick?: () => void;
}

export type NavLinkComponent = (props: NavLinkRenderProps) => ReactElement;

export interface ThreadRowLabel {
	labelId: string;
	name: string;
	color: string;
}

export interface ThreadRowSpam {
	label: ThreadRowLabel;
	/** The message still sits where it arrived, under the warning. */
	suspected: boolean;
}

export interface ThreadRowData {
	id: string;
	/**
	 * Owning IMAP account — the `accountId` path parameter of the account API,
	 * never the caller's `accountConfigId`. Optional because rows from
	 * per-mailbox listings do not carry it; a required field forced producers to
	 * substitute the always-present `accountConfigId`, which 404s every
	 * `/accounts/{accountId}/…` call made with it.
	 */
	accountId?: string;
	/** Owning mailbox — used by the `in:` search-token filter. */
	mailboxId?: string;
	/**
	 * The conversation this row belongs to. Paired with {@link mailboxId} it is
	 * enough to open the row, which is what a row found by a cross-folder search
	 * needs: its message is not in the list the reading pane resolves against.
	 */
	threadId?: string;
	fromName: string;
	fromEmail: string;
	subject: string;
	snippet: string;
	timeLabel: string;
	/** Unix epoch ms; absent in fixture rows. */
	sentDate?: number;
	isRead?: boolean;
	hasAttachment?: boolean;
	starred?: boolean;
	trust?: SenderTrustLevel;
	category?: ThreadCategory;
	/** Number of messages when the row is a thread. */
	messageCount?: number;
	/** Where the message sits, for a row shown outside its own folder. */
	folder?: ResultFolder;
	/** The Remit Spam or Phishing label the message carries. */
	spam?: ThreadRowSpam;
	/** Labels applied to this message (issue #26) — filter-, organize-, and manually-applied alike. */
	labels?: ThreadRowLabel[];
	/**
	 * A mutation on this row provably gave up — today only a delete Remit
	 * abandoned before it reached the server (issue #1002). Absent is the
	 * ordinary case AND every case the two wire fields cannot tell apart, so
	 * absence never means "settled", only "nothing this row can state".
	 */
	settlement?: RowSettlement;
}

export interface ThreadSection {
	id: string;
	/** Section label; omit for a flat list. */
	label?: string;
	threads: ThreadRowData[];
}

export interface ThreadMessageData {
	fromName: string;
	fromEmail: string;
	snippet: string;
}

export type Density = "comfortable" | "compact";
