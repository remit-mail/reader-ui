import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { SenderTrustLevel, ThreadRowData } from "@remit/ui";
import { toDisplayCategory } from "./display-category.js";
import { formatEmailDate } from "./format.js";
import { rowSettlement } from "./row-settlement.js";
import type { SearchToken } from "./search-tokens.js";
import { spamRowMark } from "./spam.js";

/**
 * Map a `RemitImapThreadMessageResponse` to the `ThreadRowData` shape used by
 * remit-ui row body components, so a row of a list that spans accounts renders
 * as the mailbox list's does.
 */
export function toThreadRowData(
	thread: RemitImapThreadMessageResponse,
	junkMailboxIds: ReadonlySet<string>,
): ThreadRowData {
	return {
		id: thread.messageId,
		accountId: thread.accountId,
		mailboxId: thread.mailboxId,
		threadId: thread.threadId,
		fromName: thread.fromName ?? thread.fromEmail ?? "Unknown",
		fromEmail: thread.fromEmail ?? "",
		subject: thread.subject ?? "(No subject)",
		snippet: thread.snippet ?? "",
		timeLabel: formatEmailDate(thread.sentDate),
		sentDate: thread.sentDate,
		isRead: thread.isRead,
		hasAttachment: thread.hasAttachment,
		starred: thread.hasStars === true,
		trust: thread.senderTrust as SenderTrustLevel,
		category: toDisplayCategory(thread.category),
		spam: spamRowMark(thread, junkMailboxIds),
		...rowSettlement(thread),
	};
}

/**
 * Returns true when `t` satisfies every token handed to it.
 *
 * The residue applier: callers pass the tokens their request could not carry —
 * `threadSearchTokens` decides which those are by reading the request back — and
 * this narrows the rows that came back by them. A token the request did carry
 * must not be passed here; the server already answered it over the whole scope,
 * and re-answering it over one page is how a criterion ends up meaning "among
 * the rows fetched so far" (#312).
 *
 * Every token is implemented so that a request carrying fewer parameters still
 * has somewhere to put the rest: no endpoint has `before:`, `after:`, `in:` or
 * `account:` in the set these tokens are split against, and each takes one
 * `from` and one `subject`, so a second of either — or one a chip overruled —
 * lands here. A row without the data a token needs (no `sentDate` for
 * `before:`/`after:`) never matches it, so it drops out rather than showing
 * under an unverifiable filter.
 */
export function matchesSearchTokens(
	t: ThreadRowData,
	tokens: SearchToken[],
): boolean {
	return tokens.every((token) => {
		switch (token.type) {
			case "from": {
				const needle = token.value.toLowerCase();
				return (
					t.fromEmail.toLowerCase().includes(needle) ||
					t.fromName.toLowerCase().includes(needle)
				);
			}
			case "subject":
				return t.subject.toLowerCase().includes(token.value.toLowerCase());
			// A row with no category is `uncategorized` — the pending state has a
			// name (issue #45), so `category:unclassified` finds it.
			case "category":
				return (t.category ?? "uncategorized") === token.category;
			case "hasAttachment":
				return t.hasAttachment === true;
			case "isUnread":
				return !t.isRead;
			case "isRead":
				return t.isRead === true;
			case "isStarred":
				return t.starred === true;
			case "after":
				return t.sentDate != null && t.sentDate >= token.epochSeconds * 1000;
			case "before":
				return t.sentDate != null && t.sentDate < token.epochSeconds * 1000;
			case "in":
				return t.mailboxId === token.mailboxId;
			case "account":
				return t.accountId === token.accountId;
			default:
				return false;
		}
	});
}
