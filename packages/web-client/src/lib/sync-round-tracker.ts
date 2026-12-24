import { syncOperationsGetSyncStatusQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountSyncStatusResponse } from "@remit/api-http-client/types.gen.ts";
import type { QueryClient } from "@tanstack/react-query";
import { isSyncingPhase } from "../hooks/useInitialSyncProgress";
import { flagChangeCount } from "./flag-changes";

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
	/** The flag changes sent when each account's last round was asked for. */
	private seenFlagChanges = new Map<string, number>();
	/**
	 * Per account, the first round asked for after its last flag change. By the
	 * end of it the mail server has taken the change, or the server has undone it.
	 */
	private flagRounds = new Map<string, number>();

	constructor(
		private readonly queryClient: QueryClient,
		private readonly onError: (accountId: string) => void,
	) {}

	private observeCached(accountId: string): void {
		const status =
			this.queryClient.getQueryData<RemitImapAccountSyncStatusResponse>(
				syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
			);
		if (status) this.observe(accountId, status);
	}

	noteRequested(accountId: string, requestedAt: number): void {
		const baseline = requestedAt - 1;
		if (baseline > (this.handledAt.get(accountId) ?? -Infinity)) {
			this.handledAt.set(accountId, baseline);
		}
		const sent = flagChangeCount();
		if (sent !== (this.seenFlagChanges.get(accountId) ?? 0)) {
			this.seenFlagChanges.set(accountId, sent);
			this.flagRounds.set(accountId, requestedAt);
			// The answer also moves the poll to the pace of a round that is awaited.
			this.readStatus(accountId);
		}
		this.observeCached(accountId);
	}

	private readStatus(accountId: string): void {
		void this.queryClient.refetchQueries(
			{
				queryKey: syncOperationsGetSyncStatusQueryKey({ path: { accountId } }),
				exact: true,
			},
			{ cancelRefetch: false },
		);
	}

	/** Whether the round that tells what became of a flag change is still to end. */
	awaitsFlagRound(
		accountId: string,
		status: RemitImapAccountSyncStatusResponse | undefined,
	): boolean {
		const round = this.flagRounds.get(accountId);
		return (
			round !== undefined &&
			!(
				(status?.syncRequestedAt ?? 0) >= round &&
				(status?.syncPhase === "complete" || status?.syncPhase === "error")
			)
		);
	}

	/**
	 * Whether this answer completes that round, which it does once. A failed round
	 * says nothing of the change, so a later one has to.
	 */
	endsFlagRound(
		accountId: string,
		status: RemitImapAccountSyncStatusResponse,
	): boolean {
		return (
			status.syncPhase === "complete" &&
			!this.awaitsFlagRound(accountId, status) &&
			this.flagRounds.delete(accountId)
		);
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
		this.readStatus(accountId);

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
		if (syncPhase === "error" && !claimed) this.onError(accountId);
	}
}
