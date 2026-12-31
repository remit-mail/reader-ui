/**
 * OutboxPane — compound component for the outbox view (/mail/outbox route).
 *
 * Usage in the list layout route:
 *
 *   <OutboxPane outboxMessageId={useOutboxDraftId()}>
 *     <MailShell
 *       list={<OutboxPane.List />}
 *       reading={<Outlet />}
 *     />
 *   </OutboxPane>
 *
 * On phone/tablet, use `<OutboxPane.Phone />` instead of the slot sub-views.
 */
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	ConfirmPrompt,
	Empty,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	LIST_ROW_SELECTOR,
	MessageListError,
	MessageListOffline,
	OutboxRow,
	OutboxStatusBadge,
	type SearchFailure,
	useRovingFocus,
} from "@remit/ui";
import {
	ArrowLeft,
	Inbox,
	MailOpen,
	Pencil,
	RotateCcw,
	Trash,
} from "@remit/ui/icons";
import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useRef,
	useState,
} from "react";
import { useDeleteDraft } from "../../hooks/useDeleteDraft";
import { useListPlace } from "../../hooks/useListPlace";
import { useOutboxList } from "../../hooks/useOutboxList";
import { useSearchTokenContext } from "../../hooks/useSearchTokenContext";
import { useSendAgain } from "../../hooks/useSendAgain";
import { formatDate as formatLocaleDate, toDate } from "../../lib/format";
import { useMailContext } from "../../lib/mail-context";
import {
	matchesOutboxSearch,
	outboxQueryIsUnsupported,
} from "../../lib/outbox-search";
import {
	isOutboxListRow,
	outboxWord,
	recipientsOf,
} from "../../lib/outbox-status";
import { normalizeSearchQuery } from "../../lib/search-query";
import { parseSearchTokens } from "../../lib/search-tokens";
import {
	useCloseOutboxDraft,
	useEditDraft,
	useOpenOutboxDraft,
} from "../../routing";
import { ListHeader } from "./ListHeader";
import { MessageBody } from "./MessageBody";

/* ------------------------------------------------------------------ */
/* Helpers (shared between List, Reading, Phone sub-views)             */
/* ------------------------------------------------------------------ */

type Mail = RemitImapOutboxMessageResponse;

const PHONE_BUTTON = "h-11 desktop:h-8";

const formatDate = (timestamp: number): string => {
	const date = toDate(timestamp);
	const isToday = date.toDateString() === new Date().toDateString();
	return isToday
		? formatLocaleDate(timestamp, { hour: "numeric", minute: "2-digit" })
		: formatLocaleDate(timestamp, { month: "short", day: "numeric" });
};

const formatDateFull = (timestamp: number): string =>
	formatLocaleDate(timestamp, { dateStyle: "medium", timeStyle: "short" });

/**
 * What an empty outbox list says. A query that filtered everything out reads
 * differently from an empty outbox, and a query the outbox cannot serve at all
 * has to say so rather than look like a search that found nothing.
 */
const outboxEmptyMessage = (
	hasQuery: boolean,
	unsupportedQuery: boolean,
): string => {
	if (unsupportedQuery) return "The outbox cannot filter on those terms";
	if (hasQuery) return "No matching outbox messages";
	return "No outbox messages";
};

/* ------------------------------------------------------------------ */
/* Context                                                              */
/* ------------------------------------------------------------------ */

interface OutboxPaneContextValue {
	/** Outbox rows, narrowed by the search query when one is active. */
	messages: RemitImapOutboxMessageResponse[];
	/** True while a query is narrowing `messages` — the empty state differs. */
	hasQuery: boolean;
	/** True when that query asks for a filter the outbox cannot apply. */
	unsupportedQuery: boolean;
	isLoading: boolean;
	/** The outbox couldn't be read. */
	failure: SearchFailure | undefined;
	/** The message the address names, which is the one the list highlights. */
	selectedMessageId: string | undefined;
	selectedMessage: RemitImapOutboxMessageResponse | undefined;
	onOpenMessage: (outboxMessageId: string) => void;
	onCloseMessage: () => void;
}

const OutboxPaneCtx = createContext<OutboxPaneContextValue | null>(null);

function useOutboxPane(): OutboxPaneContextValue {
	const ctx = useContext(OutboxPaneCtx);
	if (!ctx) throw new Error("OutboxPane.* must be used inside <OutboxPane>");
	return ctx;
}

/* ------------------------------------------------------------------ */
/* Provider                                                             */
/* ------------------------------------------------------------------ */

interface OutboxPaneProps {
	/** The open message, as the address states it. */
	outboxMessageId: string | undefined;
	children: ReactNode;
}

function OutboxPaneProvider({
	outboxMessageId: selectedMessageId,
	children,
}: OutboxPaneProps) {
	const openDraft = useOpenOutboxDraft();
	const closeDraft = useCloseOutboxDraft();

	const { mails, isLoading, failure } = useOutboxList();

	// The top bar's field scopes to this view (`in:outbox`), so a query typed
	// here narrows these rows. The list is small and already fully loaded, so
	// the narrowing is a filter over what is in hand — see lib/outbox-search.ts
	// for which fields it matches and why the filter tokens are not honored.
	// The query is parsed the same way every other engine parses it, and only
	// the free text is used: `Q3 from:billing` still matches on "Q3" rather
	// than searching the rows for the literal string "from:billing".
	// It asks nobody, so it follows the field itself: rows for an earlier text
	// never stand under a newer one.
	const { searchInput } = useMailContext();
	const tokenContext = useSearchTokenContext();
	const normalizedQuery = normalizeSearchQuery(searchInput);
	const parsedQuery = parseSearchTokens(normalizedQuery, tokenContext);
	const hasQuery = normalizedQuery.length > 0;
	const unsupportedQuery = outboxQueryIsUnsupported(parsedQuery);

	// Outbox surfaces in-flight + actionable rows only. `draft` lives in the
	// Drafts view; `sent` rows are deleted by the IMAP append handler once
	// the message lands in Sent (issue #178), but we filter defensively so a
	// successfully-sent row never lingers in the Outbox list even if APPEND
	// has not completed yet (issue #193).
	const messages = useMemo(
		() =>
			unsupportedQuery
				? []
				: mails
						.filter((item) => isOutboxListRow(item.status))
						.filter((item) => matchesOutboxSearch(item, parsedQuery.freeText)),
		[mails, parsedQuery.freeText, unsupportedQuery],
	);

	const selectedMessage = useMemo(
		() => messages.find((m) => m.outboxMessageId === selectedMessageId),
		[messages, selectedMessageId],
	);

	const ctx: OutboxPaneContextValue = {
		messages,
		hasQuery,
		unsupportedQuery,
		isLoading,
		failure,
		selectedMessageId,
		selectedMessage,
		onOpenMessage: openDraft,
		onCloseMessage: closeDraft,
	};

	return (
		<OutboxPaneCtx.Provider value={ctx}>{children}</OutboxPaneCtx.Provider>
	);
}

/* ------------------------------------------------------------------ */
/* Detail component                                                     */
/* ------------------------------------------------------------------ */

/** What a person can do with a mail after Send. One that is on its way has nothing. */
function OutboxMessageActions({ message }: { message: Mail }) {
	const { onCloseMessage } = useOutboxPane();
	const editDraft = useEditDraft();
	const sendAgain = useSendAgain();
	const remove = useDeleteDraft();
	const [isAsking, setIsAsking] = useState(false);
	const word = outboxWord(message);
	if (word === "sent") return null;

	return (
		<div className="mt-3 flex flex-wrap gap-2">
			{word === "notSent" && (
				<Button
					className={PHONE_BUTTON}
					disabled={sendAgain.isPending}
					onClick={() => sendAgain.mutate([message])}
				>
					<RotateCcw />
					Send again
				</Button>
			)}
			{word !== "sentNotFiled" && (
				<Button
					variant="secondary"
					className={PHONE_BUTTON}
					onClick={() => editDraft(message.outboxMessageId)}
				>
					<Pencil />
					Edit as draft
				</Button>
			)}
			<Button
				variant="destructive"
				className={PHONE_BUTTON}
				disabled={remove.isPending}
				onClick={() => setIsAsking(true)}
			>
				<Trash />
				Delete
			</Button>
			<ConfirmPrompt
				isOpen={isAsking}
				title="Delete the only copy?"
				confirmLabel="Delete"
				destructive
				onCancel={() => setIsAsking(false)}
				onConfirm={() => {
					setIsAsking(false);
					remove.mutate(message.outboxMessageId, { onSuccess: onCloseMessage });
				}}
			/>
		</div>
	);
}

function Addresses({
	label,
	addresses,
}: {
	label: string;
	addresses: readonly string[];
}) {
	if (addresses.length === 0) return null;
	return (
		<>
			<dt>{label}</dt>
			<dd className="wrap-anywhere">{addresses.join(", ")}</dd>
		</>
	);
}

interface OutboxMessageDetailProps {
	message: Mail;
	onBack?: () => void;
}

function OutboxMessageDetail({ message, onBack }: OutboxMessageDetailProps) {
	const word = outboxWord(message);
	return (
		<div className="h-full overflow-y-auto bg-card pb-[var(--app-tab-bar,0px)] scroll-pb-[var(--app-tab-bar,0px)]">
			<div className="border-b border-border p-4">
				{onBack && (
					<Button
						variant="ghost"
						onClick={onBack}
						className="-mt-2 -ml-2.75 h-11 text-muted-foreground"
					>
						<ArrowLeft className="size-4" />
						<span>Back</span>
					</Button>
				)}
				<h1 className="mb-3 text-xl font-semibold wrap-anywhere">
					{message.subject || "No subject"}
				</h1>
				<dl className="grid grid-cols-[3rem_1fr] gap-x-2 gap-y-1 text-dense [&_dt]:text-muted-foreground">
					<Addresses
						label="From:"
						addresses={[
							message.fromName
								? `${message.fromName} <${message.fromAddress}>`
								: message.fromAddress,
						]}
					/>
					<Addresses label="To:" addresses={message.toAddresses} />
					<Addresses label="Cc:" addresses={message.ccAddresses} />
					<Addresses label="Bcc:" addresses={message.bccAddresses} />
					<dt>Date:</dt>
					<dd>{formatDateFull(message.updatedAt)}</dd>
				</dl>
				<div className="mt-4 grid justify-items-start gap-2">
					<OutboxStatusBadge word={word} />
					{word !== "sent" && message.lastError && (
						<p className="max-w-prose text-dense wrap-anywhere">
							{message.lastError}
						</p>
					)}
				</div>
				<OutboxMessageActions message={message} />
			</div>
			<div className="p-4">
				<MessageBody html={message.htmlBody} text={message.textBody} />
			</div>
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* Sub-views                                                            */
/* ------------------------------------------------------------------ */

/**
 * Outbox list with its header.
 */
function OutboxList() {
	const {
		messages,
		hasQuery,
		unsupportedQuery,
		isLoading,
		failure,
		selectedMessageId,
		onOpenMessage,
	} = useOutboxPane();
	const listRef = useRef<HTMLDivElement>(null);
	useRovingFocus({ containerRef: listRef, itemSelector: LIST_ROW_SELECTOR });
	const { searchInput } = useMailContext();
	useListPlace({ scroller: listRef, search: searchInput });

	if (isLoading) {
		return (
			<div className="flex h-full items-center justify-center">
				<span className="text-muted-foreground">Loading...</span>
			</div>
		);
	}

	if (failure) {
		return (
			<div className="flex h-full flex-col">
				<ListHeader title="Outbox" />
				{failure === "offline" ? (
					<MessageListOffline />
				) : (
					<MessageListError {...failure} />
				)}
			</div>
		);
	}

	if (messages.length === 0) {
		return (
			<Empty className="h-full">
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<Inbox />
					</EmptyMedia>
					<EmptyTitle>
						{outboxEmptyMessage(hasQuery, unsupportedQuery)}
					</EmptyTitle>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<div className="flex h-full flex-col">
			<OutboxListHeader messages={messages} />
			<div
				ref={listRef}
				className="flex-1 overflow-y-auto pb-[var(--app-tab-bar,0px)] scroll-pb-[var(--app-tab-bar,0px)]"
			>
				{messages.map((message) => (
					<div
						key={message.outboxMessageId}
						data-message-id={message.outboxMessageId}
					>
						<OutboxRow
							recipients={recipientsOf(message)}
							subject={message.subject || "No subject"}
							time={formatDate(message.updatedAt)}
							word={outboxWord(message)}
							reason={message.lastError}
							selected={selectedMessageId === message.outboxMessageId}
							onSelect={() => onOpenMessage(message.outboxMessageId)}
						/>
					</div>
				))}
			</div>
		</div>
	);
}

/** With two or more mails that weren't sent, one button sends them all again. */
function OutboxListHeader({ messages }: { messages: Mail[] }) {
	const sendAgain = useSendAgain();
	const notSent = messages.filter(
		(message) => outboxWord(message) === "notSent",
	);
	return (
		<ListHeader title="Outbox">
			{notSent.length > 1 ? (
				<>
					<span className="shrink-0 text-xs text-faint">
						{notSent.length} not sent
					</span>
					<Button
						className={`${PHONE_BUTTON} my-1`}
						disabled={sendAgain.isPending}
						onClick={() => sendAgain.mutate(notSent)}
					>
						<RotateCcw />
						Send again
					</Button>
				</>
			) : (
				<span className="shrink-0 text-xs text-faint">
					{messages.length} {messages.length === 1 ? "message" : "messages"}
				</span>
			)}
		</ListHeader>
	);
}

/** The open outbox message beside the list, on desktop. */
function OutboxReading() {
	const { selectedMessage } = useOutboxPane();

	return (
		<section className="flex h-full w-full min-w-0 flex-col">
			<div className="min-h-0 flex-1 overflow-hidden">
				{selectedMessage ? (
					<OutboxMessageDetail
						key={selectedMessage.outboxMessageId}
						message={selectedMessage}
					/>
				) : (
					<Empty className="h-full">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<MailOpen />
							</EmptyMedia>
							<EmptyTitle>Select a message to read</EmptyTitle>
						</EmptyHeader>
					</Empty>
				)}
			</div>
		</section>
	);
}

/**
 * Phone view: detail when a message is selected, or the list.
 */
function OutboxPhone() {
	const { isLoading, selectedMessage, onCloseMessage } = useOutboxPane();

	if (selectedMessage && !isLoading) {
		return (
			<OutboxMessageDetail message={selectedMessage} onBack={onCloseMessage} />
		);
	}

	return <OutboxList />;
}

/* ------------------------------------------------------------------ */
/* Compound component assembly                                          */
/* ------------------------------------------------------------------ */

const OutboxPane = Object.assign(OutboxPaneProvider, {
	List: OutboxList,
	Reading: OutboxReading,
	Phone: OutboxPhone,
});

export { OutboxPane };
