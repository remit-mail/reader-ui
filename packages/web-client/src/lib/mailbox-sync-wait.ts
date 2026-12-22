import { MailboxSyncStatus } from "@remit/domain-enums";

type MailboxSyncStatusValue =
	(typeof MailboxSyncStatus)[keyof typeof MailboxSyncStatus];

/**
 * A folder created for a dependent write — a filter that will move mail into it,
 * or a move that lands mail there — is not usable the instant the create is
 * queued: the row exists locally with `syncStatus: pending`, and the folder does
 * not exist on the mail server until the imap-worker confirms the create and
 * flips it to `synced`. Binding the dependent write to a `pending` row races the
 * folder into existence across separate FIFO queues and cannot report a create
 * that fails. This waits for the confirmation before the dependent write runs.
 *
 * The standalone create (a folder made in settings with no dependent write) does
 * not use this — it may stay optimistic. The wait is only for the dependent case.
 *
 * The wait honours an `AbortSignal`: the surface that started the create passes
 * one and aborts it on unmount/cancel/close, so a folder that confirms after the
 * surface is gone never resolves and never fires the dependent bind or move.
 */

/** The read field the wait needs off a mailbox row. */
export interface MailboxSyncSignal {
	syncStatus?: MailboxSyncStatusValue;
}

export interface WaitForMailboxSyncedOptions<T extends MailboxSyncSignal> {
	/** Reads the row to wait on; called once per poll, and cut off with the wait. */
	fetchMailbox: (signal: AbortSignal) => Promise<T>;
	/** Aborts the wait; a late confirmation after abort resolves nothing. */
	signal?: AbortSignal;
	/** How long to wait for confirmation before giving up. */
	timeoutMs?: number;
	/** Gap before the second poll; every later gap is a quarter longer. */
	pollIntervalMs?: number;
}

export const MAILBOX_SYNC_TIMEOUT_MS = 30_000;
export const MAILBOX_SYNC_POLL_INTERVAL_MS = 1_000;

export const MAILBOX_SYNC_FAILED_MESSAGE =
	"The folder couldn't be created on the mail server. Please try again.";
export const MAILBOX_SYNC_TIMEOUT_MESSAGE =
	"The folder was created but the mail server hasn't confirmed it yet, so nothing was attached to it. It's in your folder list — try again in a moment.";

/** `setTimeout` that rejects with the signal's reason instead of outliving it. */
export const abortableDelay = (
	ms: number,
	signal?: AbortSignal,
): Promise<void> =>
	new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(signal.reason);
			return;
		}
		const timer = setTimeout(() => {
			signal?.removeEventListener("abort", onAbort);
			resolve();
		}, ms);
		const onAbort = () => {
			clearTimeout(timer);
			reject(signal?.reason);
		};
		signal?.addEventListener("abort", onAbort, { once: true });
	});

/**
 * Resolve with the mailbox row once its `syncStatus` reaches `synced` — the
 * server-confirmed row, carrying the path the server normalized the create to.
 * Reject with a failure message when the create is reported `failed`, with a
 * distinct timeout message when it never confirms within `timeoutMs`, and with
 * the signal's reason (an `AbortError`) when `signal` aborts. A row that is still
 * `pending` keeps the poll running.
 */
export async function waitForMailboxSynced<T extends MailboxSyncSignal>({
	fetchMailbox,
	signal,
	timeoutMs = MAILBOX_SYNC_TIMEOUT_MS,
	pollIntervalMs = MAILBOX_SYNC_POLL_INTERVAL_MS,
}: WaitForMailboxSyncedOptions<T>): Promise<T> {
	const timeout = AbortSignal.timeout(timeoutMs);
	const ended = signal ? AbortSignal.any([signal, timeout]) : timeout;
	let mailbox: T;
	try {
		for (let gap = pollIntervalMs; ; gap *= 1.25) {
			ended.throwIfAborted();
			mailbox = await fetchMailbox(ended);
			if (
				mailbox.syncStatus === MailboxSyncStatus.synced ||
				mailbox.syncStatus === MailboxSyncStatus.failed
			)
				break;
			await abortableDelay(gap, ended);
		}
	} catch (error) {
		if (signal?.aborted || !timeout.aborted) throw error;
		throw new Error(MAILBOX_SYNC_TIMEOUT_MESSAGE);
	}
	if (mailbox.syncStatus === MailboxSyncStatus.failed)
		throw new Error(MAILBOX_SYNC_FAILED_MESSAGE);
	return mailbox;
}
