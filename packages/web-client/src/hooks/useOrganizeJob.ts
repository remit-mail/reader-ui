import {
	organizeJobDetailOperationsGetOrganizeJobOptions,
	organizeOperationsCreateOrganizeJobMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapOrganizeJobResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { callFailureBanner } from "../lib/bulk-action-copy";
import { client } from "../lib/client";
import { mayHaveHappened } from "../lib/error-classifier";
import {
	buildOrganizeInput,
	buildRunFilterInput,
	type OrganizeDraft,
} from "../lib/organize/organize-model";
import {
	isTerminalJobState,
	nextPollDelayMs,
	type OrganizeJobState,
} from "../lib/organize/organize-poll";
import { invalidateSidebar } from "../lib/sidebar";
import {
	EVERY_THREAD_LISTING,
	invalidateThreadListQueries,
} from "../lib/thread-list-cache";

export interface OrganizeJobProgress {
	state: OrganizeJobState | undefined;
	matchedCount: number;
	appliedCount: number;
	failedCount: number;
	errorMessage: string;
}

/**
 * Why the job is not reporting, which is three separate facts (#526, #552). A
 * create that never returned an id means nothing was started; the same create
 * over a pass that already ran means that pass stands and only the retry never
 * left; a status read that failed means a job is out there and this client
 * cannot see how far it got.
 */
export interface OrganizeJobFailure {
	kind: "startFailed" | "restartFailed" | "statusUnreadable";
	error: unknown;
	/** The pass may have started: this create got no answer, or one before it. */
	unconfirmed: boolean;
}

const organizeJobFailure = (
	createError: unknown,
	statusError: unknown,
	passAlreadyRun: boolean,
	unconfirmed: boolean,
): OrganizeJobFailure | undefined => {
	if (createError) {
		return {
			kind: passAlreadyRun ? "restartFailed" : "startFailed",
			error: createError,
			unconfirmed,
		};
	}
	// Reading the status changes nothing, so a failed read leaves nothing unsure.
	if (statusError)
		return {
			kind: "statusUnreadable",
			error: statusError,
			unconfirmed: false,
		};
	return undefined;
};

/** Ends a job on the server before its next page. The API client doesn't have it yet. */
const stopJob = async (path: {
	accountId: string;
	organizeJobId: string;
}): Promise<RemitImapOrganizeJobResponse> =>
	(
		await client.post<{ 200: RemitImapOrganizeJobResponse }, unknown, true>({
			security: [{ name: "Authorization", type: "apiKey" }],
			url: "/accounts/{accountId}/organize/{organizeJobId}/stop",
			path,
			throwOnError: true,
		})
	).data;

/**
 * "All like these" — start a one-time retroactive back-apply (POST /organize)
 * and poll its status to completion (GET /organize/{organizeJobId}). Polling
 * backs off exponentially and stops the instant the job reaches a terminal
 * state (Complete / Failed / Stopped), surfacing matched / applied / failed counts. The
 * back-apply itself scans the corpus server-side; the client only reads a
 * single job row per poll.
 */
export const useOrganizeJob = (accountId: string | undefined) => {
	const [organizeJobId, setOrganizeJobId] = useState<string | undefined>();

	const [unconfirmed, setUnconfirmed] = useState(false);

	const createMutation = useMutation({
		...organizeOperationsCreateOrganizeJobMutation(),
		// A refusal says nothing about an earlier create that got no answer.
		onError: (error) =>
			setUnconfirmed((held) => held || mayHaveHappened(error)),
		onSuccess: (data) => {
			setUnconfirmed(false);
			setOrganizeJobId(data.organizeJobId);
		},
	});
	const { mutate: createJob } = createMutation;

	const path = {
		accountId: accountId ?? "",
		organizeJobId: organizeJobId ?? "",
	};
	const jobOptions = organizeJobDetailOperationsGetOrganizeJobOptions({ path });
	const jobQuery = useQuery({
		...jobOptions,
		enabled: !!accountId && !!organizeJobId,
		refetchInterval: (query) => {
			const state = query.state.data?.state;
			if (isTerminalJobState(state)) return false;
			return nextPollDelayMs(
				query.state.dataUpdateCount + query.state.errorUpdateCount,
				state,
			);
		},
	});

	const start = useCallback(
		(
			draft: OrganizeDraft,
			startPosition?: string,
			onError?: (error: unknown) => void,
		) => {
			if (!accountId) return;
			createJob(
				{
					path: { accountId },
					body: { ...buildOrganizeInput(draft), startPosition },
				},
				{ onError },
			);
		},
		[accountId, createJob],
	);

	/** Run a saved filter over the inbox, the same pass its create queued. */
	const startForFilter = useCallback(
		(filterId: string) => {
			if (!accountId) return;
			createJob({ path: { accountId }, body: buildRunFilterInput(filterId) });
		},
		[accountId, createJob],
	);

	const { refetch } = jobQuery;
	// Looks at the job already in flight again. Distinct from `start`, which
	// queues a second pass over the same mail.
	const refreshStatus = useCallback(() => {
		void refetch();
	}, [refetch]);

	// The last pass this client read. A restart replaces it only once the server
	// hands back a job id: while the create is in flight those counts are not this
	// pass's, and a create that fails leaves them standing (#552).
	const lastPass = jobQuery.data;
	const job = createMutation.isPending ? undefined : lastPass;
	const state = job?.state ?? createMutation.data?.state;
	const isDone = isTerminalJobState(job?.state);
	const canStop = job?.state === "Pending" || job?.state === "Running";

	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const stopMutation = useMutation({
		mutationFn: () => stopJob(path),
		onSuccess: (stopped) =>
			queryClient.setQueryData(jobOptions.queryKey, stopped),
		onError: (error) =>
			pushError({
				title: "Couldn't stop the run",
				...callFailureBanner(error),
			}),
	});

	const applied = job?.appliedCount ?? 0;
	// The mail that a page moved or marked shows in every list that had it.
	useEffect(() => {
		if (applied === 0) return;
		invalidateThreadListQueries(queryClient, EVERY_THREAD_LISTING);
		void invalidateSidebar(queryClient);
	}, [applied, queryClient]);

	const progress: OrganizeJobProgress = {
		state,
		matchedCount: job?.matchedCount ?? 0,
		appliedCount: applied,
		failedCount: job?.failedCount ?? 0,
		errorMessage: job?.errorMessage ?? "",
	};

	return {
		start,
		startForFilter,
		stop: canStop ? () => stopMutation.mutate() : undefined,
		watch: setOrganizeJobId,
		refreshStatus,
		progress,
		isStarting: createMutation.isPending,
		isRunning: !!organizeJobId && !isDone,
		isDone,
		failure: organizeJobFailure(
			createMutation.error,
			jobQuery.error,
			!!lastPass,
			unconfirmed,
		),
	};
};
