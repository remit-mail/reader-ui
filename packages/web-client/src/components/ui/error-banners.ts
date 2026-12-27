import type {
	PageBannerAction,
	PageBannerEntry,
	PageBannerSeverity,
} from "@remit/ui";
import { codedApiErrorBody } from "../../lib/api";

/**
 * What a person wanted done. Trash, Move and Spam all file mail, so any of them
 * settles a failure of another.
 */
export type Wanted =
	| "filed"
	| "read"
	| "starred"
	| "sender"
	| "ticked"
	| "synced"
	| `label ${string}`;

/** What a failure is about, so that it goes once that is done after all. */
export interface Unsolved {
	wanted: Wanted;
	/** The mail, the conversation, the sender's flags, the task or the account it is still wanted for. */
	ids: readonly string[];
	/**
	 * The failure for what is left once a part is done, or nothing when it then says
	 * nothing true any more. Without this it stays as it is until all is done.
	 */
	forRest?: (left: readonly string[]) => PushErrorInput | undefined;
}

export interface PushErrorInput {
	severity?: PageBannerSeverity;
	title: string;
	detail?: string;
	/** What the public report says in place of a detail that names mail or a folder. */
	reportDetail?: string;
	action?: PageBannerAction;
	onRetry?: () => void;
	retryLabel?: string;
	/** What the retry acts on. Failures that read the same on two of them stay two. */
	target?: string;
	unsolved?: Unsolved;
	/** Somebody closed it, or pressed its button. */
	onClose?: () => void;
	/** Nothing went wrong in remit, so there is nothing to report. */
	isNoFault?: boolean;
	/** The error whose detail and stack belong to this banner. */
	error?: unknown;
}

/**
 * Build the banner input for a mutation failure: the error's own message when
 * it has one, otherwise a human fallback. Shared by the previously-silent
 * mutation `onError` handlers (signature save, outbox retry/delete, draft
 * discard) so they surface a real detail instead of nothing. A fatal 5xx is
 * additionally escalated globally; this only governs the soft banner copy.
 */
export const buildMutationErrorBanner = (
	title: string,
	fallback: string,
	error: unknown,
): PushErrorInput => ({
	title,
	detail: formatErrorDetail(error) ?? fallback,
	error,
});

export const formatErrorDetail = (error: unknown): string | undefined => {
	if (error === undefined || error === null) return undefined;
	if (error instanceof Error) return error.message || undefined;
	if (typeof error === "string") return error || undefined;
	if (
		typeof error === "object" &&
		"message" in error &&
		typeof (error as { message: unknown }).message === "string"
	) {
		const message = (error as { message: string }).message;
		return message || undefined;
	}
	return undefined;
};

export const isMessageGoneFromServerError = (error: unknown): boolean =>
	codedApiErrorBody(error)?.code === "message_gone_from_server";

/**
 * Detect a "describeMessage hit a deleted/missing row" error.
 *
 * Soft-deleted ThreadMessage rows used to leak into the inbox list (#212);
 * clicking one fired `describeMessage` against an already-hard-deleted
 * Message and the backend's `NotFoundError` ("Message not found: <id>")
 * surfaced verbatim. We now filter those rows server-side, but the UI still
 * needs a graceful empty state when the cache is mid-refresh or the row
 * was just deleted in another tab.
 *
 * The backend serializes 404s as `{ message: "Message not found: <id>" }`
 * (see `packages/backend/src/error.ts`). The hey-api fetch client
 * throws the parsed JSON body as the error, so we match by message prefix.
 */
export const isMessageNotFoundError = (error: unknown): boolean => {
	const detail = formatErrorDetail(error);
	if (!detail) return false;
	return detail.startsWith("Message not found");
};

export interface BannerEntry extends PageBannerEntry {
	target?: string;
	unsolved?: Unsolved;
	onClose?: () => void;
}

const isSame = (one: BannerEntry, other: BannerEntry): boolean =>
	one.severity === other.severity &&
	one.title === other.title &&
	one.detail === other.detail &&
	one.target === other.target;

/** The same banner twice is one banner. */
export const appendBanner = (
	current: BannerEntry[],
	entry: BannerEntry,
): BannerEntry[] => [
	...current.filter((existing) => !isSame(existing, entry)),
	entry,
];

export const dismissBanner = (
	current: BannerEntry[],
	id: string,
): BannerEntry[] => current.filter((entry) => entry.id !== id);

/** The banners that still stand once `wanted` was done for `ids`. */
export const solveBanners = (
	current: BannerEntry[],
	wanted: Wanted,
	ids: readonly (string | undefined)[],
	build: (input: PushErrorInput, id: string) => BannerEntry,
): BannerEntry[] => {
	const done = new Set(ids);
	return current.flatMap((entry) => {
		const { unsolved } = entry;
		if (unsolved?.wanted !== wanted) return entry;
		const left = unsolved.ids.filter((id) => !done.has(id));
		if (left.length === unsolved.ids.length) return entry;
		if (left.length === 0) return [];
		if (!unsolved.forRest)
			return { ...entry, unsolved: { ...unsolved, ids: left } };
		const rest = unsolved.forRest(left);
		return rest ? build(rest, entry.id) : [];
	});
};

export const buildEntry = (
	input: PushErrorInput,
	id: string,
	reportHref: string | undefined,
): BannerEntry => ({
	id,
	severity: input.severity ?? "error",
	title: input.title,
	detail: input.detail,
	action: input.action,
	onRetry: input.onRetry,
	retryLabel: input.retryLabel,
	target: input.target,
	unsolved: input.unsolved,
	onClose: input.onClose,
	reportHref,
});
