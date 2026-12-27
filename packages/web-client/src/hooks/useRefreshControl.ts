import { syncOperationsTriggerSync } from "@remit/api-http-client/sdk.gen.ts";
import type { RefreshControlState } from "@remit/ui";
import { notifyManager, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { startHotSyncWindow } from "../lib/hot-sync-window";
import { useMailFreshness } from "../lib/mail-freshness";
import { refreshInboxUnread } from "../lib/sidebar";
import {
	SYNC_ROUND_ERROR,
	type SyncRoundTracker,
} from "../lib/sync-round-tracker";
import { useTelemetry } from "../lib/telemetry-context";

export type { RefreshControlState };

const messageFor = (error: unknown): string =>
	error instanceof Error && error.message
		? error.message
		: "Something went wrong";

interface AccountResult {
	accountId: string;
	enqueued: boolean;
	ok: boolean;
	message?: string;
}

const refreshOneAccount = async (
	beginPress: SyncRoundTracker["beginPress"],
	telemetry: { recordEvent: (name: string) => void },
	accountId: string,
	signal: AbortSignal,
	onInbox: () => void,
): Promise<AccountResult> => {
	if (signal.aborted) return { accountId, enqueued: false, ok: false };
	const press = beginPress(accountId, onInbox, signal);
	const triggered = await syncOperationsTriggerSync({
		path: { accountId },
		signal,
		throwOnError: true,
	})
		.then(({ data }) => ({ ok: true as const, requestedAt: data.requestedAt }))
		.catch((error: unknown) => ({ ok: false as const, error }));
	if (!triggered.ok) {
		press.cancel();
		return {
			accountId,
			enqueued: false,
			ok: false,
			message: messageFor(triggered.error),
		};
	}
	if (signal.aborted) return { accountId, enqueued: false, ok: false };
	telemetry.recordEvent("sync.triggered");
	press.accept(triggered.requestedAt);
	const outcome = await press.outcome;
	return {
		accountId,
		enqueued: true,
		ok: outcome === "complete",
		message: outcome === "error" ? SYNC_ROUND_ERROR : undefined,
	};
};

export interface UseRefreshControlOptions {
	/** Reload the view when each INBOX becomes current and once after all account results arrive. */
	reload?: () => void;
}

export interface UseRefreshControlResult {
	state: RefreshControlState;
	errorMessage?: string;
	/** Settles with the run, and holds what went wrong if something did. */
	refresh: () => Promise<string | undefined>;
}

/**
 * Drives the shared `RefreshButton`, or a phone's pull, for one or more accounts: triggers a sync
 * for each, waits for the server's own sync-status to settle — not just the
 * enqueue ack — then invalidates the queries the caller names.
 */
export const useRefreshControl = (
	accountIds: readonly string[],
	options: UseRefreshControlOptions = {},
): UseRefreshControlResult => {
	const queryClient = useQueryClient();
	const telemetry = useTelemetry();
	const { acknowledge, beginPress } = useMailFreshness();
	const [state, setState] = useState<RefreshControlState>("idle");
	const [errorMessage, setErrorMessage] = useState<string>();
	const runRef = useRef<AbortController>(null);
	useEffect(() => () => runRef.current?.abort(), []);
	const accountIdsRef = useRef(accountIds);
	accountIdsRef.current = accountIds;
	const optionsRef = useRef(options);
	optionsRef.current = options;

	// A success confirmation is a beat, not a permanent state — it hands the
	// button back to idle on its own so a stale checkmark never lingers.
	useEffect(() => {
		if (state !== "success") return;
		const timer = setTimeout(() => setState("idle"), 2000);
		return () => clearTimeout(timer);
	}, [state]);

	const refresh = useCallback(async () => {
		runRef.current?.abort();
		const ids = accountIdsRef.current;
		if (ids.length === 0) {
			// Reachable before the owning account resolves (a fresh mailbox route) or
			// when every account is muted (the unified inbox) — a click here must say
			// why it did nothing, never sit as a dead button.
			setState("error");
			setErrorMessage("Nothing to refresh yet");
			return undefined;
		}
		const run = new AbortController();
		runRef.current = run;
		setState("refreshing");
		setErrorMessage(undefined);

		startHotSyncWindow();

		const showInbox = (): void => {
			if (!run.signal.aborted) optionsRef.current.reload?.();
		};

		const results = await Promise.all(
			ids.map((accountId) =>
				refreshOneAccount(
					beginPress,
					telemetry,
					accountId,
					run.signal,
					showInbox,
				),
			),
		);
		if (run.signal.aborted) return undefined;

		const enqueued = results
			.filter((result) => result.enqueued)
			.map((result) => result.accountId);
		if (enqueued.length > 0) {
			acknowledge(enqueued);
		}
		optionsRef.current.reload?.();
		// The count can fail, or change when no folder does, as when a sender is
		// muted. No poll sees that, so every press asks once. It waits its turn
		// behind the answer that ended the press, to join what that asks for.
		notifyManager.schedule(() => void refreshInboxUnread(queryClient));

		const failures = results.filter((result) => !result.ok);
		if (failures.length === 0) {
			setState("success");
			return undefined;
		}
		setState("error");
		setErrorMessage(failures[0]?.message);
		return failures[0]?.message;
	}, [acknowledge, beginPress, queryClient, telemetry]);

	return { state, errorMessage, refresh };
};
