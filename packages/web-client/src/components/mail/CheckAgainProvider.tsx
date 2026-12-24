import { threadDetailOperationsListThreadMessagesQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { accountMessageOperationsRescanMessages } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapRescanFailureCode,
	RemitImapRescanResult,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	CheckAgainPanel,
	type ThreadRowData,
	useNoticePlaces,
} from "@remit/ui";
import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { ApiError } from "../../lib/api";
import {
	type CheckAgainFailure,
	type CheckAgainTarget,
	checkAgainFailureBanner,
	failuresOf,
	type RescanBatch,
	refusedBatch,
	rescanBatches,
} from "../../lib/check-again";
import { formatNumber } from "../../lib/format";
import { invalidateSidebar } from "../../lib/sidebar";
import {
	invalidateThreadListQueries,
	threadListCacheKeys,
} from "../../lib/thread-list-cache";
import { useErrorBanners } from "../ui/error-banner-context";
import { buildMutationErrorBanner } from "../ui/error-banners";

export type CheckAgainRequest = CheckAgainTarget;

export interface CheckAgainContextValue {
	/**
	 * Checks the messages again. A list shows the progress panel; a single
	 * message shows its new verdict in its own banner instead.
	 */
	checkAgain: (
		requests: readonly CheckAgainRequest[],
		options: { panel: boolean },
	) => void;
	/** Ids in the batch in flight. */
	pendingIds: ReadonlySet<string>;
	/** Why the last run left a message unchecked. */
	failures: ReadonlyMap<string, RemitImapRescanFailureCode>;
}

const CheckAgainContext = createContext<CheckAgainContextValue | undefined>(
	undefined,
);

/** Absent outside the app shell, where nothing can run a check. */
export const useCheckAgain = (): CheckAgainContextValue | undefined =>
	useContext(CheckAgainContext);

const idsOf = (targets: readonly CheckAgainTarget[]): string =>
	targets.map(({ messageId }) => messageId).join(",");

const sendBatch = async (
	batch: RescanBatch,
): Promise<RemitImapRescanResult> => {
	const response = await accountMessageOperationsRescanMessages({
		path: { accountId: batch.accountId },
		body: {
			messageIds: batch.targets.map((target) => target.messageId),
			move: true,
		},
	});
	if (response.data) return response.data;
	if (!response.response) throw response.error;
	const status = response.response.status;
	if (status === 403) return refusedBatch(batch, "NotPermitted");
	if (status === 404) return refusedBatch(batch, "NotFound");
	throw new ApiError(
		`Check again failed with ${status}`,
		status,
		response.error,
	);
};

/**
 * Owns every Check again run: it sends ten ids per call, one call at a time,
 * so the panel can count each batch as it lands and Stop can end the run after
 * the batch in flight. The run lives in memory and ends with the page.
 */
export function CheckAgainProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const [panel, setPanel] = useState<
		{ checked: number; total: number } | undefined
	>(undefined);
	const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
	const [failures, setFailures] = useState<
		ReadonlyMap<string, RemitImapRescanFailureCode>
	>(new Map());
	const runningRef = useRef(false);
	const stopRef = useRef(false);
	const startRef = useRef<
		((targets: CheckAgainTarget[], showPanel: boolean) => void) | undefined
	>(undefined);

	const settle = useCallback(
		(targets: readonly CheckAgainTarget[]) => {
			invalidateThreadListQueries(
				queryClient,
				threadListCacheKeys(targets.map((target) => target.mailboxId)),
			);
			void invalidateSidebar(queryClient);
			for (const threadId of new Set(targets.map((t) => t.threadId))) {
				if (!threadId) continue;
				queryClient.invalidateQueries({
					queryKey: threadDetailOperationsListThreadMessagesQueryKey({
						path: { threadId },
					}),
				});
			}
		},
		[queryClient],
	);

	const run = useCallback(
		async (targets: CheckAgainTarget[], showPanel: boolean) => {
			const total = targets.length;
			const failed: CheckAgainFailure[] = [];
			let checked = 0;
			let crash: { error: unknown; unchecked: CheckAgainTarget[] } | undefined;
			if (showPanel) setPanel({ checked, total });
			const batches = rescanBatches(targets);
			for (const [index, batch] of batches.entries()) {
				if (stopRef.current) break;
				setPendingIds(new Set(batch.targets.map((t) => t.messageId)));
				const result = await sendBatch(batch).catch((error: unknown) => {
					const unchecked = batches.slice(index).flatMap((b) => b.targets);
					crash = { error, unchecked };
				});
				if (!result) break;
				failed.push(...failuresOf(batch, result));
				checked += batch.targets.length;
				setFailures((current) => {
					const next = new Map(current);
					for (const success of result.successful) {
						next.delete(success.messageId);
					}
					for (const failure of result.failed) {
						next.set(failure.messageId, failure.code);
					}
					return next;
				});
				if (showPanel) setPanel({ checked, total });
			}
			setPendingIds(new Set());
			settle(targets);
			setPanel(undefined);
			if (failed.length > 0) {
				const retryable = failed
					.filter((failure) => failure.retryable)
					.map(({ target }) => target);
				pushError({
					...checkAgainFailureBanner(failed, total),
					target: idsOf(failed.map(({ target }) => target)),
					onRetry:
						retryable.length > 0
							? () => startRef.current?.(retryable, showPanel)
							: undefined,
				});
			}
			if (crash) {
				const { error, unchecked } = crash;
				pushError({
					...buildMutationErrorBanner(
						total === 1
							? "Couldn't check this message again"
							: `Couldn't check ${formatNumber(unchecked.length)} of ${formatNumber(total)} messages again`,
						"The check didn't finish.",
						error,
					),
					target: idsOf(unchecked),
					onRetry: () => startRef.current?.(unchecked, showPanel),
				});
			}
		},
		[pushError, settle],
	);

	const start = useCallback(
		(targets: CheckAgainTarget[], showPanel: boolean) => {
			if (targets.length === 0) return;
			if (runningRef.current) {
				pushError({
					severity: "warning",
					title: "Check again is already running",
					detail: "Wait for the run in progress to finish, or stop it.",
					target: idsOf(targets),
					onRetry: () => startRef.current?.(targets, showPanel),
				});
				return;
			}
			runningRef.current = true;
			stopRef.current = false;
			void run(targets, showPanel).finally(() => {
				runningRef.current = false;
			});
		},
		[run, pushError],
	);

	startRef.current = start;

	const checkAgain = useCallback<CheckAgainContextValue["checkAgain"]>(
		(requests, options) => {
			start([...requests], options.panel);
		},
		[start],
	);

	const value = useMemo<CheckAgainContextValue>(
		() => ({ checkAgain, pendingIds, failures }),
		[checkAgain, pendingIds, failures],
	);

	const { page } = useNoticePlaces();
	const shown = panel && (
		<CheckAgainPanel
			{...panel}
			onStop={() => {
				stopRef.current = true;
			}}
		/>
	);

	return (
		<CheckAgainContext.Provider value={value}>
			{children}
			{shown &&
				(page ? (
					createPortal(
						<div className="order-last px-2 pb-2">{shown}</div>,
						page,
					)
				) : (
					<div className="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex justify-center">
						<div className="pointer-events-auto w-full max-w-md">{shown}</div>
					</div>
				))}
		</CheckAgainContext.Provider>
	);
}

export const checkAgainRequestOfThread = (
	thread: RemitImapThreadMessageResponse,
): CheckAgainRequest => ({
	messageId: thread.messageId,
	accountId: thread.accountId,
	mailboxId: thread.mailboxId,
	threadId: thread.threadId,
	subject: thread.subject ?? "(No subject)",
});

export const checkAgainRequestOfRow = (
	row: ThreadRowData,
): CheckAgainRequest | undefined =>
	row.mailboxId && row.accountId
		? {
				messageId: row.id,
				accountId: row.accountId,
				mailboxId: row.mailboxId,
				threadId: row.threadId,
				subject: row.subject,
			}
		: undefined;
