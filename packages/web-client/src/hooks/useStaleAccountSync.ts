import { syncOperationsTriggerSync } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import pLimit from "p-limit";
import { useCallback, useEffect, useRef } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { buildMutationErrorBanner } from "../components/ui/error-banners";
import { isAbortError } from "../lib/error-classifier";
import { unaskedFlagChange } from "../lib/flag-changes";
import {
	HOT_POLL_INTERVAL_MS,
	isHotSyncWindowActive,
	subscribeHotSyncWindow,
} from "../lib/hot-sync-window";
import type { SyncRoundTracker } from "../lib/sync-round-tracker";
import { getRuntimeConfig } from "../runtime-config";

const DEFAULT_POLL_INTERVAL_SECONDS = 30;

const parsePositiveIntSeconds = (
	raw: string | undefined,
	fallback: number,
): number => {
	if (!raw) return fallback;
	const parsed = Number.parseInt(raw, 10);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

/**
 * Floor for the poll interval.
 *
 * This poll uses POST /sync, the same endpoint as a person pressing refresh,
 * and that endpoint's triggers skip the server's per-mailbox freshness gate
 * (`MAILBOX_FRESHNESS_MS`, 60s). A timer is not a person: every tick is a full
 * folder-by-folder re-enumeration for every open account, so the interval is
 * what bounds that work. Thirty seconds is the answer to how stale an open
 * tab's mail may be, and buys it at twice the fan-out the gate's own window
 * would allow. `mailboxPollIntervalSeconds` can lengthen the interval, never
 * shorten it past this.
 */
export const MIN_POLL_INTERVAL_MS = 30 * 1000;

/**
 * Resolve the configured poll interval, never returning less than
 * {@link MIN_POLL_INTERVAL_MS}.
 */
export const resolvePollIntervalMs = (
	configuredSeconds: string | undefined,
): number =>
	Math.max(
		parsePositiveIntSeconds(configuredSeconds, DEFAULT_POLL_INTERVAL_SECONDS) *
			1000,
		MIN_POLL_INTERVAL_MS,
	);

/**
 * Client-side online-poll interval (#1251): while an account's mail is open,
 * the tab re-triggers the same sync the pull-to-refresh path uses on this
 * cadence — the replacement for the server's removed "online tier".
 */
export const POLL_INTERVAL_MS = resolvePollIntervalMs(
	getRuntimeConfig().mailboxPollIntervalSeconds,
);

/**
 * The interval this tab is currently due on: the hot one while a refresh press
 * is still recent, the configured ambient one otherwise. A deployment that has
 * lengthened `mailboxPollIntervalSeconds` still gets the hot cadence for the
 * few minutes after a press, which is what makes a press mean "and keep
 * looking".
 */
export const currentPollIntervalMs = (
	now: number = Date.now(),
	ambientMs: number = POLL_INTERVAL_MS,
): number =>
	isHotSyncWindowActive(now)
		? Math.min(HOT_POLL_INTERVAL_MS, ambientMs)
		: ambientMs;

/**
 * How many background syncs this tab has open at once, over every screen. A
 * browser tab realistically has a handful of accounts, so this is a ceiling, not
 * a tuned throughput target.
 */
export const POLL_CONCURRENCY = 5;
const syncQueue = pLimit(POLL_CONCURRENCY);

/**
 * Accounts this browser tab has already asked a sync for. Survives layout
 * remounts, so an app start syncs each account once.
 */
const polledAccountIds = new Set<string>();

/** Accounts whose sync request is queued or open, whichever screen asked. */
const inFlight = new Set<string>();

/**
 * Pure predicate: has at least one full poll interval elapsed since the last
 * poll? Shared by the recurring timer and the visibility-regain catch-up
 * check so both use the exact same due-ness rule.
 */
export const hasPollIntervalElapsed = (
	now: number,
	lastPollAt: number,
	intervalMs: number = POLL_INTERVAL_MS,
): boolean => now - lastPollAt >= intervalMs;

/**
 * Pure selector: drop any accountId already mid-flight so a poll tick never
 * stacks a second request onto one still in progress.
 */
export const selectPollableAccountIds = (
	accountIds: string[],
	inFlight: ReadonlySet<string>,
): string[] => accountIds.filter((id) => !inFlight.has(id));

/**
 * Test-only helpers. Not exported from the public hook surface; consumers
 * should never reach into the module-level Set directly.
 */
export const __resetStaleAccountSyncGuard = (): void => {
	polledAccountIds.clear();
	inFlight.clear();
};
export const __peekStaleAccountSyncGuard = (): ReadonlySet<string> =>
	polledAccountIds;

/** Release the per-account guard when a request fails. */
export const handleBackgroundSyncFailure = (
	accountId: string,
	error: unknown,
): void => {
	polledAccountIds.delete(accountId);
	console.warn("[remit] background mailbox sync failed", {
		accountId,
		error,
	});
};

/**
 * The one way a screen sends its background syncs. A request belongs to the app
 * session and not to the screen that sent it: leaving the screen lets it finish,
 * and the next screen does not repeat it. `sessionFetch` ends it at sign-out.
 */
const requestSyncs = (
	accountIds: string[],
	onFailure: (accountId: string, error: unknown) => void,
	onRequested?: (
		accountId: string,
		requestedAt: number,
		change: symbol | undefined,
	) => void,
): void => {
	if (!navigator.onLine) return;
	for (const accountId of selectPollableAccountIds(accountIds, inFlight)) {
		inFlight.add(accountId);
		polledAccountIds.add(accountId);
		void syncQueue(async () => {
			const change = unaskedFlagChange(accountId);
			const result = await syncOperationsTriggerSync({
				path: { accountId },
				throwOnError: true,
			})
				.finally(() => inFlight.delete(accountId))
				.catch((error: unknown) => {
					if (!isAbortError(error)) onFailure(accountId, error);
				});
			if (result) onRequested?.(accountId, result.data.requestedAt, change);
		});
	}
};

const unpolledAccountIds = (accounts: RemitImapAccountResponse[]): string[] =>
	accounts
		.map((a) => a.accountId)
		.filter((accountId) => !polledAccountIds.has(accountId));

/**
 * The app's opening sync for a screen that keeps no poll of its own. An account
 * it could not ask for is asked for when the connection returns, or by the mail
 * layout.
 */
export const useOpeningSync = (
	accounts: RemitImapAccountResponse[] | undefined,
): void => {
	useEffect(() => {
		if (!accounts) return;
		const open = () =>
			requestSyncs(unpolledAccountIds(accounts), handleBackgroundSyncFailure);
		open();
		window.addEventListener("online", open);
		return () => window.removeEventListener("online", open);
	}, [accounts]);
};

/**
 * Sync every account the first time the app opens, then keep it fresh with a
 * recurring online poll for as long as the mail app stays open (#1251) —
 * the client-side replacement for the server's removed "online" sync tier.
 * The poll runs on the ambient interval, or the hot one for the few minutes
 * after somebody presses refresh, and only while the tab is visible.
 * The poll keeps at most one POST in flight per account.
 */
export const useStaleAccountSync = (
	accounts: RemitImapAccountResponse[],
	tracker: SyncRoundTracker,
): void => {
	const { pushError } = useErrorBanners();
	// Hold the latest accounts in a ref so the polling effect can read them without
	// re-running on every render; it re-runs only when the joined accountId
	// list actually changes (account added / removed).
	const accountsRef = useRef(accounts);
	accountsRef.current = accounts;
	const stableKey = accounts.map((a) => a.accountId).join(",");
	const onFailure = useCallback(
		(accountId: string, error: unknown) => {
			handleBackgroundSyncFailure(accountId, error);
			const email = accountsRef.current.find(
				(account) => account.accountId === accountId,
			)?.email;
			pushError(
				buildMutationErrorBanner(
					email ? `Couldn't sync ${email}` : "Couldn't sync mail",
					"The background sync failed.",
					error,
				),
			);
		},
		[pushError],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: stableKey re-runs the poll loop when the account list changes; accountsRef supplies the live list each tick
	useEffect(() => {
		let lastPollAt = Date.now();
		let timeoutId: ReturnType<typeof setTimeout> | undefined;
		const runPoll = (accountIds: string[]) => {
			lastPollAt = Date.now();
			requestSyncs(accountIds, onFailure, (accountId, requestedAt, change) =>
				tracker.noteRequested(accountId, requestedAt, change),
			);
		};

		runPoll(unpolledAccountIds(accountsRef.current));

		const poll = () => {
			runPoll(accountsRef.current.map((a) => a.accountId));
		};

		const tick = () => {
			if (document.visibilityState === "visible") {
				poll();
				timeoutId = setTimeout(tick, currentPollIntervalMs());
				return;
			}
			// Hidden: don't reschedule. `resumeVisible` resumes the loop
			// (with an immediate catch-up poll if one is due) once the tab is
			// visible again. A hot window running out while the tab is away costs
			// nothing — there is nobody watching a list to keep current.
		};

		// A tick that fired while the tab was hidden left no timer behind, so
		// coming back is the only thing that can re-arm the loop — it does so
		// unconditionally. Due-ness decides whether this tab polls *now*, never
		// whether a next tick exists: a tab that went to sleep on the hot cadence
		// and came back after the window lapsed is not due against a longer
		// ambient interval, and used to stop polling for good (#1031).
		const resumeVisible = () => {
			if (document.visibilityState !== "visible") return;
			if (timeoutId !== undefined) clearTimeout(timeoutId);
			const now = Date.now();
			const intervalMs = currentPollIntervalMs(now);
			if (hasPollIntervalElapsed(now, lastPollAt, intervalMs)) {
				poll();
				timeoutId = setTimeout(tick, intervalMs);
				return;
			}
			timeoutId = setTimeout(tick, lastPollAt + intervalMs - now);
		};

		// A press opens the hot window, but this loop may already be asleep on a
		// long ambient interval — reschedule onto the hot one rather than sit
		// out the rest of that wait. The press has just triggered its own sync,
		// so this only moves the *next* tick: never a poll on the press itself,
		// and never a tighter loop than the interval (POST /sync is deliberately
		// never coalesced, #37).
		const handleHotWindow = () => {
			if (document.visibilityState !== "visible") return;
			if (timeoutId !== undefined) clearTimeout(timeoutId);
			lastPollAt = Date.now();
			timeoutId = setTimeout(tick, currentPollIntervalMs());
		};

		timeoutId = setTimeout(tick, currentPollIntervalMs());
		document.addEventListener("visibilitychange", resumeVisible);
		window.addEventListener("online", poll);
		const unsubscribeHotWindow = subscribeHotSyncWindow(handleHotWindow);

		return () => {
			if (timeoutId !== undefined) clearTimeout(timeoutId);
			document.removeEventListener("visibilitychange", resumeVisible);
			window.removeEventListener("online", poll);
			unsubscribeHotWindow();
		};
	}, [stableKey, tracker, onFailure]);
};
