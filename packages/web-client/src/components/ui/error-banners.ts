import type {
	PageBannerAction,
	PageBannerEntry,
	PageBannerSeverity,
} from "@remit/ui";
import { codedApiErrorBody } from "../../lib/api";
export interface PushErrorInput {
	severity?: PageBannerSeverity;
	title: string;
	detail?: string;
	/** What the public report says in place of a detail that names mail or a folder. */
	reportDetail?: string;
	action?: PageBannerAction;
	onRetry?: () => void;
	/** The person closed the banner. Not called when code takes it down. */
	onDismiss?: () => void;
	/** The id of a banner this one goes below, while that one is up. */
	below?: string;
	/** The error whose detail and stack belong to this banner. */
	error?: unknown;
}

const MAX_BANNERS = 5;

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

const sameInput = (
	entry: PageBannerEntry,
	input: PushErrorInput,
	severity: PageBannerSeverity,
): boolean =>
	entry.severity === severity &&
	entry.title === input.title &&
	entry.detail === input.detail;

export const appendBanner = (
	current: PageBannerEntry[],
	entry: PageBannerEntry,
	below?: string,
): PageBannerEntry[] => {
	const filtered = current.filter(
		(existing) =>
			!sameInput(
				existing,
				{ title: entry.title, detail: entry.detail, severity: entry.severity },
				entry.severity,
			),
	);
	const found = filtered.findIndex((existing) => existing.id === below);
	const at = found < 0 ? filtered.length : found;
	const next = [...filtered.slice(0, at), entry, ...filtered.slice(at)];
	if (next.length <= MAX_BANNERS) return next;
	return next.slice(next.length - MAX_BANNERS);
};

export const dismissBanner = (
	current: PageBannerEntry[],
	id: string,
): PageBannerEntry[] => current.filter((entry) => entry.id !== id);

export const buildEntry = (
	input: PushErrorInput,
	id: string,
	reportHref: string | undefined,
): PageBannerEntry => ({
	id,
	severity: input.severity ?? "error",
	title: input.title,
	detail: input.detail,
	action: input.action,
	onRetry: input.onRetry,
	onDismiss: input.onDismiss,
	reportHref,
});
