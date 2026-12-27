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

export const SYNC_ROUND_ERROR = "Sync failed for this account";

export class SyncRoundTracker {
	private handledAt = new Map<string, number>();
	private presses = new Map<string, Set<Press>>();
	/** Accounts whose failure was told, until a round completes. */
	private failing = new Set<string>();

	constructor(
		private readonly queryClient: QueryClient,
		private readonly onError: (accountId: string, error?: unknown) => void,
		private readonly onComplete: (accountId: string) => void,
	) {}

	/** Tells of a failed background round, once for as long as the account stays broken. */
	noteFailed(accountId: string, error?: unknown): void {
		if (this.failing.has(accountId)) return;
		this.failing.add(accountId);
		this.onError(accountId, error);
	}

	private observeCached(accountId: string): void {
		const status =
			this.queryClient.getQueryData<RemitImapAccountSyncStatusResponse>(
				syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
			);
		if (status) this.observe(accountId, status);
	}

	noteRequested(accountId: string, requestedAt: number): void {
		// Later requests leave it: a slow round ends after the next one was asked for.
		if (!this.handledAt.has(accountId))
			this.handledAt.set(accountId, requestedAt - 1);
		this.observeCached(accountId);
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
		const { syncRequestedAt: stamp, syncPhase } = status;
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
		const handledAt = this.handledAt.get(accountId);
		if (
			handledAt === undefined ||
			stamp === undefined ||
			!(stamp > handledAt) ||
			(syncPhase !== "complete" && syncPhase !== "error")
		)
			return;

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

		this.handledAt.set(accountId, stamp);
		if (syncPhase === "complete") {
			this.failing.delete(accountId);
			this.onComplete(accountId);
		} else if (!claimed) this.noteFailed(accountId);
	}
}
