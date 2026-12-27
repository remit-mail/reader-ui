import { syncOperationsGetSyncStatusQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountSyncStatusResponse } from "@remit/api-http-client/types.gen.ts";
import type { QueryClient } from "@tanstack/react-query";
import { isSyncingPhase } from "../hooks/useInitialSyncProgress";

type Outcome = "complete" | "error";

interface Press {
	requestedAt?: number;
	onInbox?: () => void;
	finish: (outcome?: Outcome) => void;
}

/** What is known of one account's rounds. The times are the server's own. */
interface Rounds {
	/** The round last read to its end. Starts just before the first one asked for. */
	handledAt?: number;
	outcome?: Outcome;
	/** The account's `lastSyncAt` in that reading. */
	syncedAt?: number;
	/** The last round the server took on. */
	requestedAt?: number;
	/** How many background rounds failed in a row. */
	failures: number;
}

export const SYNC_ROUND_ERROR = "Sync failed for this account";

export class SyncRoundTracker {
	private rounds = new Map<string, Rounds>();
	private presses = new Map<string, Set<Press>>();

	constructor(
		private readonly queryClient: QueryClient,
		/** `error` is there when the request for the round got no good answer. */
		private readonly onFailed: (
			accountId: string,
			failures: number,
			error?: unknown,
		) => void,
		private readonly onWorked: (accountId: string) => void,
	) {}

	private roundsOf(accountId: string): Rounds {
		const rounds = this.rounds.get(accountId) ?? { failures: 0 };
		this.rounds.set(accountId, rounds);
		return rounds;
	}

	private observeCached(accountId: string): void {
		const status =
			this.queryClient.getQueryData<RemitImapAccountSyncStatusResponse>(
				syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
			);
		if (status) this.observe(accountId, status);
	}

	noteRequested(accountId: string, requestedAt: number): void {
		const rounds = this.roundsOf(accountId);
		// Only the first request sets it. The rounds of an account in trouble can end
		// after the next one was asked for, and they count too.
		rounds.handledAt ??= requestedAt - 1;
		rounds.requestedAt = requestedAt;
		this.observeCached(accountId);
	}

	/** A background round that was asked for without a good answer. */
	noteRequestFailed(accountId: string, error: unknown): void {
		const rounds = this.roundsOf(accountId);
		const { requestedAt = 0, handledAt = 0, failures } = rounds;
		// A round before it that was not read can have worked.
		rounds.failures = requestedAt > handledAt ? 1 : failures + 1;
		rounds.requestedAt = undefined;
		this.onFailed(accountId, rounds.failures, error);
	}

	beginPress(accountId: string, onInbox: () => void, signal: AbortSignal) {
		const presses = this.presses.get(accountId) ?? new Set<Press>();
		this.presses.set(accountId, presses);
		const abort = () => {
			press.finish();
			this.observeCached(accountId);
		};
		let resolveOutcome: (result: Outcome | undefined) => void;
		const outcome = new Promise<Outcome | undefined>((resolve) => {
			resolveOutcome = resolve;
		});
		const press: Press = {
			onInbox,
			finish: (result) => {
				if (!presses.delete(press)) return;
				signal.removeEventListener("abort", abort);
				if (presses.size === 0) this.presses.delete(accountId);
				resolveOutcome(result);
			},
		};
		// Hold the reading until the POST ack can identify this press's round.
		presses.add(press);
		signal.addEventListener("abort", abort, { once: true });

		this.observeCached(accountId);
		void this.queryClient.refetchQueries(
			{
				queryKey: syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
				exact: true,
			},
			{ cancelRefetch: false },
		);

		return {
			outcome,
			cancel: abort,
			accept: (requestedAt: number) => {
				press.requestedAt = requestedAt;
				this.noteRequested(accountId, requestedAt);
			},
		};
	}

	observe(accountId: string, status: RemitImapAccountSyncStatusResponse): void {
		const { syncRequestedAt: stamp, syncPhase, lastSyncAt } = status;
		const presses = this.presses.get(accountId);
		if (presses && isSyncingPhase(syncPhase)) {
			const inboxAt = status.mailboxes?.find(
				(mailbox) => mailbox.fullPath?.toUpperCase() === "INBOX",
			)?.lastSyncedAt;
			for (const press of presses) {
				if (
					press.requestedAt !== undefined &&
					inboxAt !== undefined &&
					inboxAt >= press.requestedAt
				) {
					const onInbox = press.onInbox;
					press.onInbox = undefined;
					onInbox?.();
				}
			}
			return;
		}
		const rounds = this.roundsOf(accountId);
		const { handledAt, outcome, syncedAt } = rounds;
		if (
			handledAt === undefined ||
			stamp === undefined ||
			(syncPhase !== "complete" && syncPhase !== "error")
		)
			return;
		// The server's queue tries a failed round again, under the same time.
		const recovered =
			stamp === handledAt && outcome === "error" && syncPhase === "complete";
		if (!(stamp > handledAt) && !recovered) return;

		let claimed = false;
		for (const press of presses ?? []) {
			if (press.requestedAt !== undefined && press.requestedAt <= stamp) {
				press.finish(syncPhase);
				claimed = true;
			}
		}
		if (
			!claimed &&
			presses &&
			[...presses].some((press) => press.requestedAt === undefined)
		)
			return;

		rounds.handledAt = stamp;
		rounds.outcome = syncPhase;
		rounds.syncedAt = lastSyncAt;

		// More rounds run than are read. When the account was synced since the last
		// reading, and before this round, a round in between worked.
		const workedBetween =
			syncedAt !== undefined &&
			lastSyncAt !== undefined &&
			lastSyncAt > syncedAt &&
			lastSyncAt < stamp;
		if (syncPhase === "complete" || workedBetween) {
			rounds.failures = 0;
			this.onWorked(accountId);
		}
		if (syncPhase === "error" && !claimed) {
			rounds.failures += 1;
			this.onFailed(accountId, rounds.failures);
		}
	}
}
