import { organizeOperationsPreviewOrganize } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapOrganizePreviewResponse } from "@remit/api-http-client/types.gen.ts";
import { type PreviewCount, UNCOUNTABLE_PREDICATE_REASON } from "@remit/ui";
import { useEffect, useRef, useState } from "react";
import { callFailureReason } from "../lib/bulk-action-copy";
import {
	buildOrganizeInput,
	type OrganizeAction,
	type OrganizeMatchPredicate,
} from "../lib/organize/organize-model";
import {
	derivePreview,
	isEvaluablePredicate,
	PREVIEW_DEBOUNCE_MS,
	type PreviewState,
	predicateSignature,
} from "../lib/organize/rule-model";

/** One page of a match, as the server answers it. */
type PreviewPage = RemitImapOrganizePreviewResponse & {
	/** Stands for exactly the mail that is counted. */
	startPosition: string;
	/** Empty on the last page. */
	nextPosition: string;
};

interface CountedMatch {
	count: number;
	/** The ids of the first page, for a sample. */
	matchedIds: readonly string[];
	startPosition: string;
}

/** Counts a whole match, page after page. The server has no bound on its size. */
const countMatch = async (
	accountId: string,
	draft: OrganizeMatchPredicate & OrganizeAction,
	signal: AbortSignal,
): Promise<CountedMatch> => {
	const read = async (startPosition?: string): Promise<PreviewPage> => {
		const { data } = await organizeOperationsPreviewOrganize({
			path: { accountId },
			body: { ...buildOrganizeInput(draft), startPosition },
			signal,
			throwOnError: true,
		});
		return data as PreviewPage;
	};
	const first = await read();
	let count = first.matchedCount;
	let next = first.nextPosition;
	while (next) {
		const page = await read(next);
		count += page.matchedCount;
		next = page.nextPosition;
	}
	return {
		count,
		matchedIds: first.messageIds,
		startPosition: first.startPosition,
	};
};

/**
 * The live match count for the edited rule (RFC 038 D1). Every predicate change
 * schedules a debounced count and, until it lands, reports
 * the last count as stale so the count never blanks and the commit gate can
 * hold apply.
 *
 * A change ends the count of the rule before it, so a slow one never overwrites a
 * newer one, and the server reads no page that nobody waits for.
 *
 * With an `action`, mail that is in its folder already is not counted.
 */
export interface RulePreview {
	count: PreviewCount;
	/** The first of the counted mail. */
	matchedIds: readonly string[];
	/** What to start a job with, so that it covers exactly the counted mail. */
	startPosition?: string;
}

export const useRulePreview = (
	accountId: string | undefined,
	predicate: OrganizeMatchPredicate,
	action?: OrganizeAction,
): RulePreview => {
	const currentSignature = predicateSignature(predicate, action);

	const [state, setState] = useState<PreviewState>({});

	const draftRef = useRef({ ...predicate, ...action });
	draftRef.current = { ...predicate, ...action };
	// A predicate the matcher rejects outright is never sent — the request would
	// 500, and a 500 is not a count. The editor says so instead and holds the
	// commit for the scopes that would run this same matcher.
	const countable = isEvaluablePredicate(predicate);

	useEffect(() => {
		if (!accountId || !countable) return;
		if (currentSignature === state.previewedSignature) return;
		if (currentSignature === state.errorSignature) return;

		const controller = new AbortController();
		const { signal } = controller;
		const handle = setTimeout(() => {
			countMatch(accountId, draftRef.current, signal)
				.then((counted) => {
					if (signal.aborted) return;
					setState({ ...counted, previewedSignature: currentSignature });
				})
				.catch((error: unknown) => {
					if (signal.aborted) return;
					setState((previous) => ({
						...previous,
						error: callFailureReason(error) ?? "Couldn't count matches.",
						errorSignature: currentSignature,
					}));
				});
		}, PREVIEW_DEBOUNCE_MS);

		return () => {
			clearTimeout(handle);
			controller.abort();
		};
	}, [
		accountId,
		countable,
		currentSignature,
		state.previewedSignature,
		state.errorSignature,
	]);

	if (!countable) {
		return {
			count: { status: "error", reason: UNCOUNTABLE_PREDICATE_REASON },
			matchedIds: [],
		};
	}
	const isCurrent = state.previewedSignature === currentSignature;
	return {
		count: derivePreview(state, currentSignature),
		matchedIds: (isCurrent && state.matchedIds) || [],
		startPosition: isCurrent ? state.startPosition : undefined,
	};
};
