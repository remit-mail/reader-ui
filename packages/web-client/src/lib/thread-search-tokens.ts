/**
 * The parsed search tokens as `threadOperationsSearchThreads` parameters, plus
 * the tokens that request cannot carry.
 *
 * A token the request drops does not narrow anything, so the mailbox answers a
 * weaker question than the one that was asked and returns mail the user
 * excluded — `is:starred` handing back unstarred mail. Every token is therefore
 * accounted for exactly once: either the request carries it, or it comes back
 * as residue for the caller to apply over the returned rows
 * (`matchesSearchTokens`).
 *
 * Membership is decided by reading the request back rather than by tracking
 * which branch set what: a token is carried when the request that will be sent
 * asks for exactly what the token asks for. That covers the cases where one
 * parameter has to answer for several tokens — the endpoint takes a single
 * `from`, a single `subject` and one boolean per state, so a second `from:` or
 * a contradicting `is:read` cannot be expressed and becomes residue.
 *
 * The inbox chips own the parameters they set: a chip is a control on screen,
 * a token is text in a field, and where they disagree the visible control wins
 * and the token drops to residue (where, contradicting the chip, it matches
 * nothing — which is the honest answer to a contradiction).
 */

import type {
	RemitImapThreadMessageResponse,
	UnifiedThreadOperationsListAllThreadsData,
} from "@remit/api-http-client/types.gen.ts";
import { matchesSearchTokens, toThreadRowData } from "./thread-rows.js";

/** Search tokens read no spam mark, so the row needs no Spam folders. */
const NO_SPAM_FOLDERS: ReadonlySet<string> = new Set();

import type { InboxFilterParams, ThreadSearchQuery } from "./inbox-filters.js";
import type { SearchToken } from "./search-tokens.js";

type AllThreadsQuery = NonNullable<
	UnifiedThreadOperationsListAllThreadsData["query"]
>;

/** The search parameters the tokens themselves set. */
export type ThreadSearchTokenParams = Pick<
	ThreadSearchQuery,
	"from" | "subject" | "category" | "unread" | "starred" | "attachments"
> &
	Pick<AllThreadsQuery, "accountId" | "mailboxId" | "before" | "after">;

/** A parameter name a listing endpoint accepts. */
export type ThreadSearchTokenParamName = keyof ThreadSearchTokenParams;

/**
 * Every parameter `searchThreads` takes, the default set.
 *
 * `listAllThreads` takes these and the dates, the account and the folder too. A caller names its own set rather
 * than inheriting this one: the set is what decides which tokens come back as residue, and an
 * endpoint that grows or loses a parameter has to say so where it is called.
 */
export const THREAD_SEARCH_TOKEN_PARAMS: readonly ThreadSearchTokenParamName[] =
	["from", "subject", "category", "unread", "starred", "attachments"];

export interface ThreadSearchTokens {
	/** What the tokens add to the request. */
	params: ThreadSearchTokenParams;
	/** The tokens the request does not carry; apply these over the rows. */
	residual: SearchToken[];
}

/** The first value wins: the endpoint takes one value per parameter. */
const firstValue = <T>(values: T[]): T | undefined => values[0];

const isoInstant = ({ epochSeconds }: { epochSeconds: number }): string =>
	new Date(epochSeconds * 1000).toISOString();

const paramsFromTokens = (
	tokens: readonly SearchToken[],
): ThreadSearchTokenParams => {
	const from = firstValue(
		tokens.filter((t) => t.type === "from").map((t) => t.value),
	);
	const subject = firstValue(
		tokens.filter((t) => t.type === "subject").map((t) => t.value),
	);
	const category = firstValue(
		tokens.filter((t) => t.type === "category").map((t) => t.category),
	);
	const unread = firstValue(
		tokens
			.filter((t) => t.type === "isUnread" || t.type === "isRead")
			.map((t) => t.type === "isUnread"),
	);
	const starred = tokens.some((t) => t.type === "isStarred") ? true : undefined;
	const attachments = tokens.some((t) => t.type === "hasAttachment")
		? true
		: undefined;
	const accountId = firstValue(
		tokens.filter((t) => t.type === "account").map((t) => t.accountId),
	);
	const mailboxId = firstValue(
		tokens.filter((t) => t.type === "in").map((t) => t.mailboxId),
	);
	const before = firstValue(
		tokens.filter((t) => t.type === "before").map(isoInstant),
	);
	const after = firstValue(
		tokens.filter((t) => t.type === "after").map(isoInstant),
	);
	return {
		...(from !== undefined ? { from } : {}),
		...(subject !== undefined ? { subject } : {}),
		...(category !== undefined ? { category: [category] } : {}),
		...(unread !== undefined ? { unread } : {}),
		...(starred !== undefined ? { starred } : {}),
		...(attachments !== undefined ? { attachments } : {}),
		...(accountId !== undefined ? { accountId } : {}),
		...(mailboxId !== undefined ? { mailboxId } : {}),
		...(before !== undefined ? { before } : {}),
		...(after !== undefined ? { after } : {}),
	};
};

/** Whether the request being sent asks for exactly what this token asks for. */
const isCarried = (
	request: ThreadSearchTokenParams,
	token: SearchToken,
): boolean => {
	switch (token.type) {
		case "from":
			return request.from?.toLowerCase() === token.value.toLowerCase();
		case "subject":
			return request.subject?.toLowerCase() === token.value.toLowerCase();
		case "category":
			return (
				request.category?.length === 1 && request.category[0] === token.category
			);
		case "isUnread":
			return request.unread === true;
		case "isRead":
			return request.unread === false;
		case "isStarred":
			return request.starred === true;
		case "hasAttachment":
			return request.attachments === true;
		case "in":
			return request.mailboxId === token.mailboxId;
		case "account":
			return request.accountId === token.accountId;
		case "before":
			return request.before === isoInstant(token);
		case "after":
			return request.after === isoInstant(token);
	}
};

const narrowTo = (
	params: ThreadSearchTokenParams,
	carries: readonly ThreadSearchTokenParamName[],
): ThreadSearchTokenParams =>
	Object.fromEntries(
		Object.entries(params).filter(([name]) =>
			carries.includes(name as ThreadSearchTokenParamName),
		),
	);

/**
 * Split the tokens into the parameters the thread listing takes and the residue
 * the caller has to apply itself. `chipParams` are the parameters already set
 * by the filter chips, which win where they overlap; `carries` names the
 * parameters the endpoint being called actually accepts.
 */
export function threadSearchTokens(
	tokens: readonly SearchToken[],
	chipParams: InboxFilterParams = {},
	carries: readonly ThreadSearchTokenParamName[] = THREAD_SEARCH_TOKEN_PARAMS,
): ThreadSearchTokens {
	const params = narrowTo(paramsFromTokens(tokens), carries);
	const request: ThreadSearchTokenParams = {
		...params,
		...narrowTo(chipParams, carries),
	};
	return {
		params,
		residual: tokens.filter((token) => !isCarried(request, token)),
	};
}

/**
 * The rows that satisfy every residual token. Identity when there is none.
 *
 * `accountId` names the account the rows belong to. A per-mailbox listing does
 * not carry one on the row — the mailbox already answers it — and a row whose
 * account is unknown cannot satisfy `account:`, so it drops rather than showing
 * under a filter nothing verified.
 */
export function applyResidualTokens(
	threads: RemitImapThreadMessageResponse[],
	residual: readonly SearchToken[],
	accountId?: string,
): RemitImapThreadMessageResponse[] {
	if (residual.length === 0) return threads;
	const tokens = [...residual];
	return threads.filter((thread) => {
		const row = toThreadRowData(thread, NO_SPAM_FOLDERS);
		return matchesSearchTokens(
			{ ...row, accountId: row.accountId ?? accountId },
			tokens,
		);
	});
}
