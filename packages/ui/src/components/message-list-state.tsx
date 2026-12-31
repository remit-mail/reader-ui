import { CloudOff, Inbox, LoaderCircle } from "../icons.js";
import { cn } from "../lib/cn.js";
import { FailureAlert } from "./failure-alert.js";
import { Button } from "./ui/button.js";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "./ui/empty.js";
import { Skeleton } from "./ui/skeleton.js";

/** Non-ready states the flat mailbox list can be in. "ready" renders rows. */
export type ListState = "ready" | "loading" | "empty" | "offline" | "error";

/** Eight rows in the shape of a message row: sender, subject, snippet. */
export function MessageListLoading() {
	return (
		<div role="status" aria-busy="true" aria-label="Loading messages">
			{Array.from({ length: 8 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: list is static, no stable id
				<div key={i} className="grid gap-2 px-5 py-2.5">
					<Skeleton className="h-3.5 w-1/3" />
					<Skeleton className="h-3.5 w-4/5" />
					<Skeleton className="h-3 w-full" />
				</div>
			))}
		</div>
	);
}

/**
 * How much of the collection the filter was applied to.
 *
 * `whole-folder` is a SQL `where` over the mailbox — an empty result means the
 * folder holds no matching mail. `loaded-pages` is a criterion evaluated over
 * the rows fetched so far, which D19-S3 keeps alive for the off-row criteria
 * (`senderTrust`, `dkimMismatch`) that page with a continuation token: an empty
 * result there means nothing matched yet, not that nothing matches.
 *
 * `whole-list` is the same for a list that is not a folder: the unified inbox,
 * Starred or a label.
 *
 * `whole-search` is a search whose reach is not the list's own: past the inboxes,
 * or into the one folder it names. Trash and muted accounts stay out of it, so it
 * claims the search and never every folder.
 *
 * A value rather than a `complete` flag, so another reach is a case to add and
 * not a boolean to reinterpret.
 */
export type FilterReach =
	| "whole-folder"
	| "whole-list"
	| "whole-search"
	| "loaded-pages";

/**
 * What narrows the list, the way out of it, and how far it reached. All three
 * together: the label cannot arrive without its escape, and the reach cannot be
 * left to a default, because it decides which completeness sentence is true.
 */
export interface MessageListFilter {
	/**
	 * The narrowing as a noun phrase the headline reads "No " in front of:
	 * "Personal mail", "unread mail with an attachment". Whatever narrows the
	 * list belongs in it — a category chip, an attribute chip, a typed token —
	 * because this object's presence is what tells the reader the collection is
	 * filtered rather than empty (#1126).
	 */
	label: string;
	reach: FilterReach;
	/** A search is on, also one of tokens alone, whose words are none. */
	searching?: boolean;
	onClear: () => void;
}

export interface MessageListEmptyProps {
	/** Absent when nothing narrows the list. */
	filter?: MessageListFilter;
	/**
	 * Name of the collection being listed, e.g. "Inbox". Absent for a plain
	 * mailbox, which keeps the generic copy. Cross-account collections that are
	 * not mailboxes (Flagged) name themselves here rather than being called one.
	 */
	scopeLabel?: string;
	searchQuery?: string;
}

/**
 * Empty list state. Unfiltered copy is a plain "No messages…" line, switching
 * to the search variant when a query is active.
 *
 * Under a filter it says how much was read (design D19). An empty list looks
 * identical whether it is correct or broken, which is how #315's bug survived
 * a mailbox holding thousands of matching messages. The sentence comes from the
 * filter's own reach, so a filtered empty state always carries one and never
 * claims more than the query did.
 */
export function MessageListEmpty({
	filter,
	scopeLabel,
	searchQuery,
}: MessageListEmptyProps) {
	const query = searchQuery?.trim();
	const searching = Boolean(query) || filter?.searching;

	return (
		<Empty
			className={cn(
				"h-full",
				// At the top, where a phone's keyboard doesn't cover it.
				searching && "max-md:h-auto max-md:flex-none",
			)}
		>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<Inbox />
				</EmptyMedia>
				<EmptyTitle>
					{filter
						? filteredHeadline(filter.label, scopeLabel, query)
						: unfilteredCopy(query, scopeLabel)}
				</EmptyTitle>
				{filter && (
					<EmptyDescription
						className={cn(
							searching && filter.reach !== "loaded-pages" && "max-md:hidden",
						)}
					>
						{COMPLETENESS_COPY[filter.reach]}
					</EmptyDescription>
				)}
			</EmptyHeader>
			{filter && (
				<EmptyContent>
					<Button
						variant="secondary"
						onClick={filter.onClear}
						className="h-11 desktop:h-8"
					>
						Clear filter
					</Button>
				</EmptyContent>
			)}
		</Empty>
	);
}

/**
 * The one sentence a filtered empty list always carries. `loaded-pages` states
 * what is true of a bounded read and nothing more; the wording it should settle
 * on belongs with whoever moves the off-row criteria on-row (D7).
 */
const COMPLETENESS_COPY: Record<FilterReach, string> = {
	"whole-folder": "Every message in this folder was checked.",
	"whole-list": "Every message in this list was checked.",
	"whole-search": "Every message this search covers was checked.",
	"loaded-pages": "Only the messages loaded so far were checked.",
};

function unfilteredCopy(
	query: string | undefined,
	scopeLabel: string | undefined,
): string {
	if (query) return "No messages match your search";
	if (scopeLabel) return `No messages in ${scopeLabel}`;
	return "No messages in this mailbox";
}

/** One string, not JSX, so the copy stays a single text node and reads whole. */
function filteredHeadline(
	narrowing: string,
	scopeLabel: string | undefined,
	query: string | undefined,
): string {
	if (query) return `No results for “${query}” in ${narrowing}`;
	if (scopeLabel) return `No ${narrowing} in ${scopeLabel}`;
	return `No ${narrowing}`;
}

/** There is no connection, so nobody knows what the list holds. It loads by itself. */
export function MessageListOffline({
	description = "Mail loads when you're online.",
}: {
	description?: string;
}) {
	return (
		<Empty role="status" className="h-full">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CloudOff />
				</EmptyMedia>
				<EmptyTitle>No connection</EmptyTitle>
				<EmptyDescription>{description}</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

/**
 * Another page in flight below rows already rendered. Says so in words: a bare
 * spinner (`MessageList.tsx:1429-1433`) is one of the ways "not fetched yet"
 * reads as "nothing there".
 */
export function MessageListLoadingMore() {
	return (
		<div
			className="flex items-center justify-center gap-2 py-4 text-dense text-muted-foreground"
			role="status"
			aria-live="polite"
		>
			<LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
			<span>Loading more&hellip;</span>
		</div>
	);
}

/**
 * Fail-hard list error (ux.md): an alert where the rows would be, which stops
 * the list — never a toast, never a control left looking healthy. States plainly
 * what failed, surfaces the underlying message, and offers a way back (Retry)
 * plus a way for the failure to go somewhere (Report).
 */
export function MessageListError({
	message = "Something went wrong loading this mailbox.",
	onRetry,
	onReport,
}: {
	message?: string;
	onRetry?: () => void;
	onReport?: () => void;
}) {
	return (
		<FailureAlert
			className="mx-2 my-2 w-auto"
			title="Couldn't load messages"
			error={message}
			onRetry={onRetry}
		>
			{onReport && (
				<Button
					variant="ghost"
					size="sm"
					className="min-h-11 desktop:min-h-7"
					onClick={onReport}
				>
					Report a problem
				</Button>
			)}
		</FailureAlert>
	);
}
