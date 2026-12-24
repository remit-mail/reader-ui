import type {
	RemitImapRescanFailureCode,
	RemitImapRescanResult,
} from "@remit/api-http-client/types.gen.ts";
import { CHECK_AGAIN_FAILURE_SENTENCES } from "@remit/ui";
import { formatNumber } from "./format";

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

export interface CheckAgainFailure {
	target: CheckAgainTarget;
	code: RemitImapRescanFailureCode;
	retryable: boolean;
}

/** The messages one rescan answer left unchecked, and why. */
export const failuresOf = (
	batch: RescanBatch,
	result: RemitImapRescanResult,
): CheckAgainFailure[] =>
	batch.targets.flatMap((target) => {
		const failure = result.failed.find(
			({ messageId }) => messageId === target.messageId,
		);
		return failure
			? [{ target, code: failure.code, retryable: failure.retryable }]
			: [];
	});

/** The most subjects a banner names for one cause: a whole search can hold thousands. */
const NAMED_SUBJECTS = 3;

const namedSubjects = (subjects: readonly string[]): string => {
	const rest = subjects.length - NAMED_SUBJECTS;
	const named = subjects.slice(0, NAMED_SUBJECTS).join(", ");
	return rest > 0 ? `${named} and ${formatNumber(rest)} more` : named;
};

/** One banner for a whole run, with each cause said once. */
export const checkAgainFailureBanner = (
	failures: readonly CheckAgainFailure[],
	total: number,
) => {
	const subjects = new Map<RemitImapRescanFailureCode, string[]>();
	for (const { target, code } of failures)
		subjects.set(code, [...(subjects.get(code) ?? []), target.subject]);
	return {
		title:
			total === 1
				? "Couldn't check this message again"
				: `Couldn't check ${formatNumber(failures.length)} of ${formatNumber(total)} messages again`,
		detail: [...subjects]
			.map(
				([code, named]) =>
					`${namedSubjects(named)}: ${CHECK_AGAIN_FAILURE_SENTENCES[code]}`,
			)
			.join(" "),
		reportDetail: [...subjects.keys()]
			.map((code) => CHECK_AGAIN_FAILURE_SENTENCES[code])
			.join(" "),
	};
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
