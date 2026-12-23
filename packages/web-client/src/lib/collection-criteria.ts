/**
 * What a collection view — the unified inbox, Starred or a label — asks
 * `listAllThreads` for, and what is left over.
 *
 * Every criterion the view offers — the category chip, the Unread and Has
 * attachment chips, and the `from:` / `subject:` / `category:` / `is:unread` /
 * `is:read` / `has:attachment` / `is:starred` / `account:` / `in:` / `before:` /
 * `after:` tokens typed in the field — is a parameter of the listing, so all of
 * them travel with it. A criterion applied over the pages loaded so far is the defect this replaces: a
 * starred collection is paged, so anything below the newest page was invisible
 * to it (#308, #1128).
 *
 * On Starred, `starred` is the view rather than a criterion: the request always
 * carries it, which is what makes `is:starred` a carried token instead of
 * residue. Elsewhere it is a criterion like any other.
 *
 * A chip beats a token where both set the same parameter — a control on screen
 * beats text in a field — and the overruled token drops to the residue, where
 * it matches nothing, which is the honest answer to a contradiction.
 */
import type { InboxFilterCriteria } from "./inbox-filters.js";
import { inboxFilterParams } from "./inbox-filters.js";
import type { ListReach } from "./row-swipes.js";
import type { SearchToken } from "./search-tokens.js";
import {
	type ThreadSearchTokenParamName,
	type ThreadSearchTokenParams,
	threadSearchTokens,
} from "./thread-search-tokens.js";

/**
 * A list that spans accounts, as the listing parameter that names it: the
 * starred mail, one label's folders, or the unified inbox. The listing's own
 * scope is the inbox of every account that is not muted, so the unified inbox
 * only has to leave the muted senders out.
 */
export type ThreadCollection =
	| { starred: true }
	| { labelId: string }
	| { muted: false };

export const STARRED: ThreadCollection = { starred: true };
export const UNIFIED_INBOX: ThreadCollection = { muted: false };

/**
 * The token parameters `listAllThreads` carries, which is every parameter it
 * takes. `from` and `subject` joined them once the operation grew a parameter
 * for each field: its one free-text parameter matches both at once, so neither
 * token could be asked for on its own and both were applied over the pages
 * already fetched — a match below them never appeared (#1128).
 */
export const COLLECTION_TOKEN_PARAMS: readonly ThreadSearchTokenParamName[] = [
	"from",
	"subject",
	"category",
	"unread",
	"starred",
	"attachments",
	"accountId",
	"mailboxId",
	"before",
	"after",
];

export interface CollectionRequest {
	/** What the request narrows by, chips and carried tokens together. */
	criteria: ThreadSearchTokenParams;
	/** The tokens no parameter carries; apply these over the returned rows. */
	residual: SearchToken[];
}

export const collectionCriteria = (
	collection: ThreadCollection,
	chips: InboxFilterCriteria,
	tokens: readonly SearchToken[],
): CollectionRequest => {
	const chipParams = inboxFilterParams(chips);
	const { params, residual } = threadSearchTokens(
		tokens,
		{ ...chipParams, ...collection },
		COLLECTION_TOKEN_PARAMS,
	);
	return { criteria: { ...params, ...chipParams }, residual };
};

/** The criteria a collection view narrows its listing by, all server-applied. */
export interface CollectionCriteria extends ThreadSearchTokenParams {
	/**
	 * Free text, matched against subject, From and the body preview over the
	 * whole collection.
	 */
	query?: string;
}

/**
 * Which folders the server takes the rows from: the inboxes or the one folder a
 * token names, everything a star surfaces from, or everything a search does.
 */
export const listReach = (
	collection: ThreadCollection,
	{ mailboxId, starred, query }: CollectionCriteria,
): ListReach => {
	if (mailboxId) return "folder";
	if ("starred" in collection || starred) return "starred";
	return "labelId" in collection || query ? "search" : "folder";
};

// The collection and `order` are the view itself, not a criterion, so they are
// set last: no chip can widen the listing past the collection or reorder it.
export const collectionQuery = (
	collection: ThreadCollection,
	criteria: CollectionCriteria,
) => ({
	...criteria,
	...collection,
	order: "desc" as const,
});

/** The count of a collection's unread mail, asked for without its rows. */
export const collectionUnreadQuery = (
	collection: ThreadCollection,
	criteria: CollectionCriteria = {},
) => ({
	...collectionQuery(collection, criteria),
	unread: true,
	count: true,
	results: false,
});
