import type {
	RemitImapRescanFailureCode,
	RemitImapRescanResult,
} from "@remit/api-http-client/types.gen.ts";
import type { CheckAgainFailure } from "@remit/ui";

/** The most message ids one rescan call accepts. */
export const RESCAN_BATCH_SIZE = 10;

export interface CheckAgainTarget {
	messageId: string;
	accountId: string;
	mailboxId: string;
	threadId: string | undefined;
	subject: string;
}

export interface RescanBatch {
	accountId: string;
	targets: CheckAgainTarget[];
}

/**
 * The calls a run makes: rescan is per account and takes ten ids, so the
 * selection splits by account first, then into tens, keeping its order.
 */
export const rescanBatches = (
	targets: readonly CheckAgainTarget[],
): RescanBatch[] => {
	const byAccount = new Map<string, CheckAgainTarget[]>();
	for (const target of targets) {
		const group = byAccount.get(target.accountId) ?? [];
		group.push(target);
		byAccount.set(target.accountId, group);
	}
	const batches: RescanBatch[] = [];
	for (const [accountId, group] of byAccount) {
		for (let start = 0; start < group.length; start += RESCAN_BATCH_SIZE) {
			batches.push({
				accountId,
				targets: group.slice(start, start + RESCAN_BATCH_SIZE),
			});
		}
	}
	return batches;
};

/** The messages one rescan answer left unchecked, and why. */
export const failuresOf = (
	batch: RescanBatch,
	result: RemitImapRescanResult,
): CheckAgainFailure[] => {
	const byId = new Map(batch.targets.map((t) => [t.messageId, t]));
	return result.failed.map((failure) => ({
		messageId: failure.messageId,
		subject: byId.get(failure.messageId)?.subject ?? "(No subject)",
		code: failure.code,
		retryable: failure.retryable,
	}));
};

/** A refusal of the whole call, read as the same refusal for every id in it. */
export const refusedBatch = (
	batch: RescanBatch,
	code: Extract<RemitImapRescanFailureCode, "NotFound" | "NotPermitted">,
): RemitImapRescanResult => ({
	successful: [],
	failed: batch.targets.map((target) => ({
		messageId: target.messageId,
		code,
		retryable: false,
	})),
});
