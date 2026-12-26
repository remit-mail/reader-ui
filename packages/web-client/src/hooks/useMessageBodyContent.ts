import { messageOperationsDescribeMessageQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapDescribeMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import {
	type BodyContentKind,
	type BodyFetchReason,
	classifyBodyFetchFailure,
	describedText,
	pickRenderablePart,
	type RenderableBodyPart,
} from "../lib/message-body-source";
import { fetchOfflineContent, getOfflineRuntime } from "../lib/offline-runtime";
import { sessionFetch } from "../lib/session";
import { useTelemetry } from "../lib/telemetry-context";
import { messageKeys } from "./queries/keys";
import { useNoConnection } from "./useNoConnection";

export interface MessageBodyContent {
	kind: BodyContentKind;
	body: string;
}

/**
 * Error thrown by `fetchBodyContent`. Carries a discriminated `reason` so the
 * UI can render a specific banner (see MessageBody). Also exposes the HTTP
 * `status` (when applicable) for log breadcrumbs / debugging.
 */
export class BodyFetchError extends Error {
	readonly reason: BodyFetchReason;
	readonly status?: number;
	/** Seconds to wait before retrying — set from `Retry-After` on a 202. */
	readonly retryAfterSeconds?: number;

	constructor(
		reason: BodyFetchReason,
		message: string,
		status?: number,
		retryAfterSeconds?: number,
	) {
		super(message);
		this.name = "BodyFetchError";
		this.reason = reason;
		this.status = status;
		this.retryAfterSeconds = retryAfterSeconds;
	}
}

/**
 * Parse a `Retry-After` header (delta-seconds form) into a bounded number of
 * seconds. Falls back to 1s when the header is absent or unparseable, and caps
 * the delay so a hostile/huge value can't wedge the query.
 */
export const parseRetryAfterSeconds = (headerValue: string | null): number => {
	const parsed = Number.parseInt(headerValue ?? "", 10);
	if (!Number.isFinite(parsed) || parsed <= 0) return 1;
	return Math.min(parsed, 30);
};

/** Max 202 retries before the body-fetch surfaces a `not-ready` banner. */
export const MAX_NOT_READY_RETRIES = 8;

/**
 * The content route names signature failures and edge refusals in this header.
 * Its presence alone says nothing about whether the login session expired.
 */
const REASON_HEADER = "x-remit-403-reason";

/**
 * Validate that the Content-Type matches what the picker expected. text/plain
 * parts must never come back as text/html — the dev-server emits
 * application/octet-stream and CloudFront serves whatever Content-Type S3
 * stored, neither of which is text/html for a plain-text part. Catching the
 * mismatch here means a misconfigured edge or a bucket-policy bypass can't
 * smuggle HTML into the renderer.
 */
export const isContentTypeMismatch = (
	expected: BodyContentKind,
	contentType: string | null,
): boolean => {
	const ct = (contentType ?? "").toLowerCase();
	if (expected === "text" && ct.startsWith("text/html")) return true;
	return false;
};

/**
 * Fetch the renderable body part (HTML preferred, plain-text fallback) for a
 * message via CloudFront. The Lambda@Edge JWT verifier (`/content/*`) accepts
 * both `Cookie: id_token=…` and `Authorization: Bearer …`; same-origin
 * cookies aren't set in the SPA today, so we forward the session bearer token
 * from the auth seam via the Authorization header — same pattern as the API
 * auth interceptor.
 *
 * Throws on non-2xx so the surrounding `useQuery` exposes `isError` and the
 * caller can render an alert banner. Never silently substitutes an empty
 * body — the user must know the difference between "empty" and "failed"
 * (memory: feedback_never_hide_failure).
 */
export const fetchBodyContent = async (
	url: string,
	expected: BodyContentKind,
	signal?: AbortSignal,
): Promise<string> => {
	const response = await fetchOfflineContent(
		url,
		expected === "html" ? "text/html" : "text/plain",
		() => sessionFetch(url, { signal }),
	);
	// 202 = the body is not synced yet. The content route has re-armed the sync
	// cue; retry after `Retry-After` seconds rather than rendering the placeholder
	// body (a 202 is `ok`, so this must be caught before the success path).
	if (response.status === 202) {
		throw new BodyFetchError(
			"not-ready",
			"Message body is still syncing",
			202,
			parseRetryAfterSeconds(response.headers.get("Retry-After")),
		);
	}
	if (!response.ok) {
		const edgeReason = response.headers.get(REASON_HEADER);
		const reason = classifyBodyFetchFailure(response.status, edgeReason);
		throw new BodyFetchError(
			reason,
			`Failed to load message body (${response.status} ${response.statusText}${edgeReason ? `: ${edgeReason}` : ""})`,
			response.status,
		);
	}
	const contentType = response.headers.get("content-type");
	if (isContentTypeMismatch(expected, contentType)) {
		throw new BodyFetchError(
			"content-type-mismatch",
			`Refusing to render message body — expected ${expected}, got Content-Type ${contentType}`,
		);
	}
	return response.text();
};

interface UseMessageBodyContentOptions {
	messageId?: string;
	bodyParts?: readonly RenderableBodyPart[];
	enabled?: boolean;
}

/**
 * React-query wrapper that picks the renderable body part for a message and
 * reads its text: from the cached description when that carries it, else from
 * the part's `contentUrl`. Returns `picked = null` (no error) when the message
 * has no renderable text/html part — e.g. an attachment-only message — so the
 * caller can render an empty-state affordance without surfacing an error.
 */
export const useMessageBodyContent = ({
	messageId,
	bodyParts,
	enabled = true,
}: UseMessageBodyContentOptions) => {
	const picked = bodyParts ? pickRenderablePart(bodyParts) : null;
	const telemetry = useTelemetry();
	const loadStartRef = useRef<number | null>(null);
	const queryClient = useQueryClient();
	// Set by `retryDelay` when a `not-ready` (202) failure is being retried, and
	// consumed by the next `queryFn` call.
	const pendingDescribeRefetchRef = useRef(false);

	// A new message/part invalidates any pending describe-refetch left over from
	// the previous query — it belongs to a retry sequence that no longer
	// applies. Adjusted during render (React's documented pattern for resetting
	// state derived from a changing prop) rather than a useEffect, so the reset
	// is visible to the very next queryFn call instead of racing it.
	const bodyQueryKeyRef = useRef<string | null>(null);
	const bodyQueryKey =
		messageId && picked ? `${messageId}:${picked.contentUrl}` : null;
	if (bodyQueryKeyRef.current !== bodyQueryKey) {
		bodyQueryKeyRef.current = bodyQueryKey;
		pendingDescribeRefetchRef.current = false;
	}

	const describeKey = messageOperationsDescribeMessageQueryKey({
		path: { messageId: messageId ?? "" },
	});
	const described = () =>
		queryClient.getQueryData<RemitImapDescribeMessageResponse>(describeKey);

	const partKey = [
		...messageKeys.body(messageId ?? ""),
		picked?.partPath ?? null,
	];
	/** A description can sign the same part's URL anew; its text stays the same. */
	const loadedText = () =>
		queryClient
			.getQueriesData<string>({ queryKey: partKey })
			.find(([, text]) => text !== undefined)?.[1];

	const query = useQuery({
		queryKey: [...partKey, picked?.contentUrl ?? null],
		queryFn: async ({ signal }) => {
			if (!picked) throw new Error("No renderable body part");
			if (!messageId) throw new Error("No messageId");
			const refetchDescribe = () =>
				queryClient.refetchQueries(
					{ queryKey: describeKey },
					{ throwOnError: true },
				);
			const retryAfterNotReady = pendingDescribeRefetchRef.current;
			pendingDescribeRefetchRef.current = false;
			if (retryAfterNotReady) await refetchDescribe();
			try {
				return (
					describedText(described(), picked) ??
					(await fetchBodyContent(picked.contentUrl, picked.kind, signal))
				);
			} catch (error) {
				if (
					!(error instanceof BodyFetchError) ||
					error.reason !== "link-expired"
				)
					throw error;
				await refetchDescribe();
				const renewed = described()?.bodyParts.find(
					(part) => part.partPath === picked.partPath,
				);
				if (!renewed) throw error;
				return (
					describedText(described(), picked) ??
					fetchBodyContent(renewed.contentUrl, picked.kind, signal)
				);
			}
		},
		// There on the first render, and kept when a later description leaves it out.
		initialData: () => describedText(described(), picked) ?? loadedText(),
		enabled: enabled && !!messageId && !!picked,
		networkMode: getOfflineRuntime() ? "always" : "online",
		// "always" turns it off, and a text that isn't kept would never come.
		refetchOnReconnect: true,
		staleTime: 5 * 60 * 1000,
		gcTime: 30 * 60 * 1000,
		// A `not-ready` (202) body is still syncing — keep retrying with the
		// server's `Retry-After` as the base for exponential backoff, capped at 30s.
		// Other errors keep the app-wide default (no retry) so failures surface
		// promptly.
		retry: (failureCount, error) =>
			error instanceof BodyFetchError &&
			error.reason === "not-ready" &&
			failureCount < MAX_NOT_READY_RETRIES,
		retryDelay: (attempt, error) => {
			if (error instanceof BodyFetchError && error.reason === "not-ready") {
				pendingDescribeRefetchRef.current = true;
				return Math.min(
					(error.retryAfterSeconds ?? 1) * 1000 * 2 ** attempt,
					30_000,
				);
			}
			return Math.min(1000 * 2 ** attempt, 30_000);
		},
		// A missing/forbidden body (404/403 body-missing, auth) renders the inline
		// MessageBodyErrorBanner below — a single sub-resource failure must not nuke
		// the whole app to the fatal overlay. A 5xx still escalates globally
		// (meta.softError is ignored for 5xx — #1059 / #1231 / #1232).
		meta: { softError: true },
	});

	const isLoading = query.isLoading && !!picked;
	const isOffline = useNoConnection(query);

	// `picked` is null for two different reasons, and a caller that treats them
	// alike is wrong about one of them: the message has not arrived yet, or it
	// arrived carrying nothing renderable. Only the second is a fact about the
	// message, and only it may be stated to the reader (#1030).
	const hasNoRenderablePart = bodyParts !== undefined && picked === null;

	useEffect(() => {
		if (isLoading) {
			loadStartRef.current = performance.now();
		}
	}, [isLoading]);

	useEffect(() => {
		if (query.isSuccess && loadStartRef.current !== null) {
			telemetry.recordTiming(
				"message.body.load",
				Math.round(performance.now() - loadStartRef.current),
			);
			loadStartRef.current = null;
		}
	}, [query.isSuccess, telemetry]);

	// A newer description can bring a newer text than the query holds.
	const text = describedText(described(), picked) ?? query.data;
	const kind = picked?.kind;
	// The same object until the text changes: the composer builds its quote, and
	// with it the draft it saves, from this one.
	const data = useMemo<MessageBodyContent | undefined>(
		() => (text && kind ? { kind, body: text } : undefined),
		[text, kind],
	);

	return {
		picked,
		data,
		/** The text is here, and there is nothing in it. */
		isEmpty: text === "",
		isLoading,
		isOffline,
		hasNoRenderablePart,
		isError: query.isError,
		error: query.error,
		refetch: query.refetch,
	};
};
