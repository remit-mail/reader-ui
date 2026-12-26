/**
 * Drafts view grouping logic.
 *
 * Pure function: takes Remit outbox drafts and IMAP thread rows and returns
 * two labeled sections:
 *
 *  1. Not yet sent (Remit) — outbox rows with status === "draft" belonging to
 *     the account that owns the open \Drafts mailbox, after the texts that only
 *     this tab has.
 *  2. On the server — IMAP \Drafts thread rows already loaded for the mailbox.
 *
 * Sections with no rows are omitted entirely. A search narrows the first section
 * here, because its drafts are loaded in full. The server narrows the second.
 *
 * --- Dedup note ---
 * Remit draft rows and IMAP \Drafts messages are rendered in both sections
 * without client-side dedup. There is currently no IMAP APPEND-as-draft path
 * and no IMAP uid / Message-ID back-reference on the outbox model, so the two
 * sets are distinct objects with no shared key. If a future change starts
 * appending Remit drafts into IMAP \Drafts the dedup key would be the RFC822
 * `Message-ID` header. Until that ships, rendering both sections faithfully is
 * the correct behaviour (issue #505).
 */

import type {
	RemitImapOutboxMessageResponse,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { ThreadRowData, ThreadSection } from "@remit/ui";
import { nextTryAt, type WaitingText } from "../hooks/useSaveDraft";
import { formatEmailDate } from "./format.js";
import { containsWords } from "./outbox-search.js";
import { rowSettlement } from "./row-settlement.js";
import type { ParsedSearchQuery } from "./search-tokens.js";
import { matchesSearchTokens } from "./thread-rows.js";

/**
 * Map a Remit outbox draft to the ThreadRowData shape used by @remit/ui row
 * components.
 */
export function toDraftRowData(
	draft: RemitImapOutboxMessageResponse,
): ThreadRowData {
	const recipients = draft.toAddresses.join(", ");
	return {
		id: draft.outboxMessageId,
		accountId: draft.accountId,
		fromName: draft.fromName ?? draft.fromAddress ?? "Me",
		fromEmail: draft.fromAddress ?? "",
		subject: draft.subject || "(No subject)",
		snippet: recipients ? `To: ${recipients}` : "(No recipients)",
		timeLabel: formatEmailDate(draft.updatedAt),
		isRead: true,
	};
}

/** Why nothing saves this text by itself any more, and what a person can do. */
export const waitingProblem = ({
	failure,
	mayBeSent,
	isSaving,
}: WaitingText): string | undefined => {
	if (
		!failure ||
		mayBeSent ||
		isSaving ||
		nextTryAt(failure) !== Number.POSITIVE_INFINITY
	)
		return undefined;
	return `Not saved yet. ${failure.reason} ${failure.isRefused ? "Open it to change or discard it." : "Open it to try again."}`;
};

/** What it says about a text that isn't saved is what to do about it. */
const waitingSnippet = ({
	accountId,
	toAddresses,
	mayBeSent,
	isSaving,
}: WaitingText): string => {
	if (isSaving) return "Saving…";
	if (mayBeSent) return "May have been sent. Look in Sent first.";
	if (toAddresses.length === 0) return "Not saved yet. Add a To address.";
	if (!accountId) return "Not saved yet. Choose an account in From.";
	return `Not saved yet. To: ${toAddresses.join(", ")}`;
};

/** A text that only this tab has, as a row of the same shape. */
export function toWaitingRowData(text: WaitingText): ThreadRowData {
	return {
		id: text.key,
		accountId: text.accountId,
		fromName: "Me",
		fromEmail: "",
		subject: text.subject || "(No subject)",
		// The problem has more lines than a snippet.
		snippet: waitingProblem(text) ? "" : waitingSnippet(text),
		timeLabel: formatEmailDate(text.keptAt),
		isRead: true,
	};
}

/**
 * Map a RemitImapThreadMessageResponse to the ThreadRowData shape used by
 * @remit/ui row body components.  Mirrors toThreadRowData in lib/thread-rows.ts.
 */
export function toImapDraftRowData(
	thread: RemitImapThreadMessageResponse,
): ThreadRowData {
	return {
		id: thread.messageId,
		accountId: thread.accountId,
		fromName: thread.fromName ?? thread.fromEmail ?? "Unknown",
		fromEmail: thread.fromEmail ?? "",
		subject: thread.subject ?? "(No subject)",
		snippet: thread.snippet ?? "",
		timeLabel: formatEmailDate(thread.sentDate),
		isRead: thread.isRead,
		hasAttachment: thread.hasAttachment,
		starred: thread.hasStars === true,
		...rowSettlement(thread),
	};
}

/**
 * Whether a draft written in remit answers the search. It looks at what the
 * draft holds, not at what its row says about it. The list doesn't tell which
 * drafts have files, so `has:attachment` finds none of them.
 */
const matchesSearch = (
	draft: Pick<
		RemitImapOutboxMessageResponse,
		"toAddresses" | "ccAddresses" | "bccAddresses" | "subject" | "textBody"
	>,
	row: ThreadRowData,
	sentDate: number,
	{ freeText, tokens }: ParsedSearchQuery,
): boolean => {
	const { subject = "", textBody } = draft;
	return (
		containsWords(
			[
				subject,
				row.fromName,
				row.fromEmail,
				...draft.toAddresses,
				...draft.ccAddresses,
				...draft.bccAddresses,
				textBody,
			],
			freeText,
		) && matchesSearchTokens({ ...row, subject, sentDate }, tokens)
	);
};

export interface GroupDraftSectionsInput {
	/** All outbox messages. Will be filtered to status === "draft" and accountId. */
	outboxMessages: RemitImapOutboxMessageResponse[];
	/** Texts that only this tab has. One without an account shows in each Drafts. */
	waitingTexts: readonly WaitingText[];
	/** The accountId that owns the open \Drafts mailbox. */
	accountId: string;
	/** Thread rows already loaded for the \Drafts mailbox (IMAP). */
	imapThreads: RemitImapThreadMessageResponse[];
	/** What to look for, if anything. The IMAP rows are the server's answer to it. */
	search?: ParsedSearchQuery;
}

/**
 * Group outbox drafts and IMAP thread rows into the two-section Drafts view.
 *
 * @param input.outboxMessages  Full outbox list (will be filtered here).
 * @param input.waitingTexts    Texts that only this tab has.
 * @param input.accountId       Owner account of the open \Drafts mailbox.
 * @param input.imapThreads     IMAP \Drafts threads already loaded.
 * @param input.search          Narrows the outbox drafts and the waiting texts.
 * @returns                     Array of ThreadSection — empty sections omitted.
 */
export function groupDraftSections({
	outboxMessages,
	waitingTexts,
	accountId,
	imapThreads,
	search,
}: GroupDraftSectionsInput): ThreadSection[] {
	// Only outbox rows with status === "draft" for this account. failed/blocked
	// rows live in the Outbox view and must never appear in Drafts (issue #505).
	const remitDrafts = [
		...waitingTexts
			.filter((text) => !text.accountId || text.accountId === accountId)
			.filter(
				(text) =>
					!search ||
					matchesSearch(text, toWaitingRowData(text), text.keptAt, search),
			)
			.map(toWaitingRowData),
		...outboxMessages
			.filter((m) => m.status === "draft" && m.accountId === accountId)
			.filter(
				(m) =>
					!search || matchesSearch(m, toDraftRowData(m), m.updatedAt, search),
			)
			.map(toDraftRowData),
	];

	const imapDrafts = imapThreads.map(toImapDraftRowData);

	const sections: ThreadSection[] = [];

	if (remitDrafts.length > 0) {
		sections.push({
			id: "remit-drafts",
			label: "Not yet sent (Remit)",
			threads: remitDrafts,
		});
	}

	if (imapDrafts.length > 0) {
		sections.push({
			id: "imap-drafts",
			label: "On the server",
			threads: imapDrafts,
		});
	}

	return sections;
}
