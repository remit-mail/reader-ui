import { threadOperationsSearchThreads } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapThreadMessageResponse,
	ThreadOperationsSearchThreadsData,
} from "@remit/api-http-client/types.gen.ts";
import type { WizardMessage } from "@remit/ui";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	type ActiveBulkRun,
	type BulkRunRequest,
	useBulkRun,
} from "../components/mail/BulkRunProvider";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { formatErrorDetail } from "../components/ui/error-banners";
import {
	BULK_ACTION_CHUNK_SIZE,
	type BulkActionProgress,
	type BulkActionTarget,
	type BulkRunStart,
	type EscalatedAction,
} from "../lib/bulk-actions";
import { formatEmailDate } from "../lib/format";
import { listPages } from "../lib/list-pages";
import { NetworkError } from "../lib/network-error";

/** What selecting a whole search asks the server — the same filters the visible
 *  list is searching with, minus pagination/count knobs. */
export type EscalationSearchQuery = Pick<
	NonNullable<ThreadOperationsSearchThreadsData["query"]>,
	| "order"
	| "query"
	| "subject"
	| "from"
	| "unread"
	| "starred"
	| "attachments"
	| "category"
>;

/** The most one page of a search can hold. */
const PAGE_SIZE = 500;

export type EscalationPhase =
	| { kind: "idle" }
	| { kind: "counting"; found: number }
	| { kind: "escalated"; messages: readonly WizardMessage[] };

const toWizardMessage = (
	row: RemitImapThreadMessageResponse,
): WizardMessage => ({
	id: row.messageId,
	sender: row.fromName || row.fromEmail || "Unknown",
	subject: row.subject ?? "(No subject)",
	date: formatEmailDate(row.sentDate),
});

/**
 * A label leaves the mail where it is, and with it the selection, as it does ticked
 * rows. Applying it again after a failure then covers the same mail.
 */
const endsSelectionAfter = ({ kind }: EscalatedAction): boolean =>
	kind !== "label";

/**
 * A label on a few ticked rows is one call, with no steps to count and nothing left
 * to stop. Showing it as a run would move the list down and back within a second.
 */
const hasProgress = ({ action, progress }: ActiveBulkRun): boolean =>
	action.kind !== "label" || progress.total > BULK_ACTION_CHUNK_SIZE;

interface UseEscalatedActionsOptions {
	mailboxId: string;
	/** The mailbox in the user's words, for a commit refused while this runs. */
	mailboxLabel?: string;
	/** Disables escalation entirely (e.g. not searching). Resets any in-flight
	 *  phase back to idle. */
	enabled: boolean;
	/** Identifies the active predicate; escalation resets to idle whenever this
	 *  changes (a different search is a different question). */
	predicateKey: string;
	searchQuery: EscalationSearchQuery;
	/**
	 * States how a run ended, for a user who is no longer looking at any screen
	 * that could show it. Handed to the run's owner rather than called here, so
	 * an ending that lands after this hook unmounted is still said (#112).
	 */
	reportEnding?: BulkRunRequest["reportEnding"];
}

export interface UseEscalatedActionsResult {
	phase: EscalationPhase;
	/**
	 * Read every message the search matches, and switch the selection to those.
	 * They are what the user is asked about and what a run then covers, so mail
	 * that comes in later is in neither. The server's own count can't stand in for
	 * them: it stops at 1,000 for a text search.
	 */
	escalate: () => void;
	/**
	 * Stop whatever this mailbox has running — its count, and the run when the
	 * run is its own. The request in flight is aborted and nothing further leaves
	 * (#113); a delete the server has already accepted still applies, so the
	 * batch on the wire is what a stop is worth. A no-op when nothing is running.
	 * Cancelling a count here never reaches a run in another mailbox: that run is
	 * not what this screen is offering to stop, and ending it would be silent.
	 * The only thing that ends a run in flight: leaving the selection, the
	 * wizard, the search or the mailbox does not.
	 */
	stop: () => void;
	/**
	 * Drop an escalated selection back to bounded without confirming anything.
	 * A run in flight goes on, and one that ends the selection owns the phase and
	 * holds it until then, so this is a no-op under that one — the selection the
	 * user is leaving and the run they started from it are two different things.
	 */
	clear: () => void;
	/** True while a run over this mailbox is in flight, whichever screen started it. */
	isRunning: boolean;
	/** True while that run is one that ends the selection. A label doesn't. */
	endsSelection: boolean;
	/** The action in flight, for status and progress wording. Absent for one call of a label. */
	runningAction: EscalatedAction | undefined;
	progress: BulkActionProgress | undefined;
	/**
	 * Runs `action` in chunks. Each target names the account that owns it, so a
	 * selection spanning accounts is sent as one batch per account rather than
	 * as one batch the endpoint refuses whole (#872). Resolves once the run ends
	 * for any reason — cancelled, errored, or complete — with a
	 * `done`/`failedIds` outcome the caller reads to decide what is still
	 * outstanding, or with the refusal of a run that never started because
	 * another one is still going.
	 *
	 * The run itself belongs to `BulkRunProvider`, which outlives every screen
	 * that can show it: the caches, the refusal replay, the failure banner and
	 * the ending are its, so none of them are lost when the surface that started
	 * the run goes (#112).
	 */
	runAction: (
		action: EscalatedAction,
		targets: readonly (string | BulkActionTarget)[],
		screen?: Pick<BulkRunRequest, "claimEnding" | "onReplay">,
	) => Promise<BulkRunStart>;
}

export const useEscalatedActions = ({
	mailboxId,
	mailboxLabel,
	enabled,
	predicateKey,
	searchQuery,
	reportEnding,
}: UseEscalatedActionsOptions): UseEscalatedActionsResult => {
	const [phase, setPhase] = useState<EscalationPhase>({ kind: "idle" });
	// The count's own signal, which is not the run's: leaving the search ends a
	// count, and never a run (#112).
	const countAbortRef = useRef<AbortController | undefined>(undefined);
	const { run, start, stop: stopRun } = useBulkRun();
	const { pushError } = useErrorBanners();

	// The live run, when it is this mailbox's. A run is mail leaving one mailbox,
	// so it reports on that mailbox's list — not on whichever list is on screen.
	const activeRun = run?.mailboxId === mailboxId ? run : undefined;
	const isRunning = activeRun !== undefined;
	const shownRun = activeRun && hasProgress(activeRun) ? activeRun : undefined;
	const endsSelection =
		activeRun !== undefined && endsSelectionAfter(activeRun.action);
	// Read by callbacks that must not close over a stale render's answer.
	const isRunningRef = useRef(false);
	isRunningRef.current = isRunning;
	const endsSelectionRef = useRef(false);
	endsSelectionRef.current = endsSelection;

	// A different search (or leaving the search or the list) makes any in-flight
	// escalation meaningless — it would otherwise keep counting or offering to
	// act on a search the visible list no longer reflects. The selection goes; a
	// run already going does not. It covers the messages it was started with, and
	// reports what it reached, wherever the list moved on to.
	// biome-ignore lint/correctness/useExhaustiveDependencies: enabled/predicateKey are trigger-only — the reset itself reads neither.
	useEffect(() => {
		setPhase({ kind: "idle" });
		return () => countAbortRef.current?.abort();
	}, [enabled, predicateKey]);

	const searchQueryRef = useRef(searchQuery);
	searchQueryRef.current = searchQuery;

	const escalate = useCallback(() => {
		const controller = new AbortController();
		const { signal } = controller;
		countAbortRef.current = controller;
		const query = searchQueryRef.current;
		const readAll = async (): Promise<WizardMessage[]> => {
			const pages = listPages(async (continuationToken) => {
				const { data } = await threadOperationsSearchThreads({
					path: { mailboxId },
					query: { ...query, continuationToken, limit: PAGE_SIZE },
					signal,
					throwOnError: true,
				});
				return {
					items: data.items ?? [],
					continuationToken: data.continuationToken,
				};
			});
			const messages: WizardMessage[] = [];
			for await (const page of pages) {
				messages.push(...page.map(toWizardMessage));
				if (!signal.aborted)
					setPhase({ kind: "counting", found: messages.length });
			}
			return messages;
		};
		setPhase({ kind: "counting", found: 0 });
		readAll().then(
			(messages) => {
				if (!signal.aborted) setPhase({ kind: "escalated", messages });
			},
			(error: unknown) => {
				// A stopped count rejects with its own abort. That is the press the
				// user made, not a failure to report back to them.
				if (signal.aborted) return;
				setPhase({ kind: "idle" });
				pushError({
					title: "Couldn't count matching messages",
					detail:
						error instanceof NetworkError
							? "Remit got no answer. Try again."
							: (formatErrorDetail(error) ?? "The count didn't finish."),
					error,
				});
			},
		);
	}, [mailboxId, pushError]);

	const stop = useCallback(() => {
		countAbortRef.current?.abort();
		setPhase((held) => (held.kind === "counting" ? { kind: "idle" } : held));
		if (isRunningRef.current) stopRun(mailboxId);
	}, [stopRun, mailboxId]);

	const clear = useCallback(() => {
		if (endsSelectionRef.current) return;
		countAbortRef.current?.abort();
		setPhase({ kind: "idle" });
	}, []);

	const runAction = useCallback<UseEscalatedActionsResult["runAction"]>(
		async (action, targets, screen) => {
			const started = await start({
				action,
				mailboxId,
				mailboxLabel,
				targets,
				reportEnding,
				...screen,
			});

			// The escalated selection was what the run was confirmed from, and the
			// run has now happened to it. A refused commit leaves it standing: the
			// selection is still the question, and stopping the other run is what
			// makes it answerable.
			if (started.kind === "ran" && endsSelectionAfter(action))
				setPhase({ kind: "idle" });
			return started;
		},
		[mailboxId, mailboxLabel, reportEnding, start],
	);

	return {
		phase,
		escalate,
		stop,
		clear,
		isRunning,
		endsSelection,
		runningAction: shownRun?.action,
		progress: shownRun?.progress,
		runAction,
	};
};
