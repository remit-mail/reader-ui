import {
	messageBulkOperationsUpdateFlags,
	messageBulkOperationsUpdateMessageLabels,
} from "@remit/api-http-client/sdk.gen.ts";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	bulkActionFailureDetail,
	bulkActionFailureTitle,
	bulkRunBusyRefusal,
	callFailureBanner,
	refusedBanner,
	runRefusedBanner,
} from "../../lib/bulk-action-copy";
import {
	type ApplyBatch,
	type BulkActionProgress,
	type BulkActionTarget,
	type BulkRunOutcome,
	type BulkRunStart,
	type EscalatedAction,
	mailboxesTouchedBy,
	runChunkedAction,
} from "../../lib/bulk-actions";
import { sendDelete } from "../../lib/delete-call";
import { sendMove } from "../../lib/move-call";
import { holdUpdates } from "../../lib/pwa-update";
import { invalidateSidebar } from "../../lib/sidebar";
import {
	EVERY_THREAD_LISTING,
	invalidateThreadListQueries,
	OPEN_THREAD,
	threadListCacheKeys,
} from "../../lib/thread-list-cache";
import { useErrorBanners } from "../ui/error-banner-context";
import { isMessageNotFoundError, type Wanted } from "../ui/error-banners";
import { isFolderRoleRefusal } from "../ui/folder-role-refusal";
import {
	isPlacementRefusal,
	placementRefusalBanner,
} from "../ui/placement-refusal";
import { useRoleAppointmentPrompt } from "./RoleAppointmentPromptProvider";

const wantedOf = (action: EscalatedAction): Wanted => {
	if (action.kind === "label") return `label ${action.labelId}`;
	return action.kind === "markRead" ? "read" : "filed";
};

const applyBulkAction = (
	queryClient: QueryClient,
	action: EscalatedAction,
	targets: readonly (string | BulkActionTarget)[],
): ApplyBatch => {
	const rows = new Map(
		targets.flatMap((target) =>
			typeof target === "string" ? [] : [[target.id, target] as const],
		),
	);
	return async (ids, signal) => {
		const row = rows.get(ids[0]);
		if (action.kind === "move")
			return sendMove(
				{
					messageIds: ids,
					destinationMailboxId: action.destinationMailboxId,
					expectedMailboxId: row?.mailboxId,
				},
				signal,
			);
		if (action.kind === "markRead")
			return (
				await messageBulkOperationsUpdateFlags({
					body: { messageIds: ids, isRead: true },
					signal,
					throwOnError: true,
				})
			).data;
		if (action.kind === "label")
			return (
				await messageBulkOperationsUpdateMessageLabels({
					body: {
						messageIds: ids,
						labelId: action.labelId,
						action: "Apply",
					},
					signal,
					throwOnError: true,
				})
			).data;
		return sendDelete(
			queryClient,
			ids,
			action.retriedIn !== undefined && !row
				? { accountId: action.retriedIn, permanent: false, isRetry: true }
				: row,
			signal,
		);
	};
};

export interface BulkRunRequest {
	action: EscalatedAction;
	/** The mailbox the run belongs to — where its progress shows on return. */
	mailboxId: string;
	/** That mailbox in the user's words, for a refusal that names this run. */
	mailboxLabel?: string;
	targets: readonly (string | BulkActionTarget)[];
	/**
	 * States how the run ended, once no screen is left reporting on it in place.
	 * Called by the provider rather than by the caller, so an ending that lands
	 * after the surface unmounted is still said out loud (#112). Absent on a
	 * surface with nowhere to say it.
	 */
	reportEnding?: (
		kind: EscalatedAction["kind"],
		matched: number,
		outcome: BulkRunOutcome,
	) => void;
	/**
	 * Handed the release for this run's ending, for a screen that is showing the
	 * ending itself. The claim is made inside `start`, for the run it starts, so
	 * a commit that starts no run holds nothing over the ending of one that is
	 * already going (#112). Released when that screen goes.
	 */
	claimEnding?: (release: () => void) => void;
	/**
	 * Handed the run that takes this one's place once a missing folder is chosen,
	 * and what it covers, for a screen that is still up to show it.
	 */
	onReplay?: (
		replay: Promise<BulkRunStart>,
		targets: BulkRunRequest["targets"],
	) => void;
}

/** A run in flight, as any screen reads it. */
export interface ActiveBulkRun {
	action: EscalatedAction;
	mailboxId: string;
	/** Seeded with how many the run covers, so the bar has a denominator before
	 *  the first batch comes back. */
	progress: BulkActionProgress;
}

interface BulkRunContextValue {
	run: ActiveBulkRun | undefined;
	/**
	 * Runs `request`, or refuses it because one is already going. There is one
	 * slot: a second run would page behind the first's bar and answer to the
	 * first's Stop, so it is refused with the run in flight named rather than
	 * queued or started alongside.
	 */
	start: (request: BulkRunRequest) => Promise<BulkRunStart>;
	/**
	 * Ends the run `mailboxId` owns: the request on the wire is aborted and
	 * nothing more leaves. A stop aimed at any other mailbox is not this run's,
	 * and reaches nothing.
	 */
	stop: (mailboxId: string) => void;
}

const BulkRunContext = createContext<BulkRunContextValue | undefined>(
	undefined,
);

/**
 * The owner of a chunked bulk run (#112).
 *
 * A run is mail leaving the mailbox, and it outlives every screen that can show
 * it: the wizard invites the user to close it mid-run, and nothing stops them
 * navigating to another mailbox on top of that. Held in the surface that started
 * it, the progress, the count and the cancellation all unmounted with the route,
 * so returning showed nothing, Stop reached nothing, and an ending that landed
 * after the move was dropped in silence.
 *
 * Mounted at the root beside the other app-lifetime providers, this holds the
 * run instead: its progress, its `AbortController`, the caches it invalidates,
 * the refusal it replays and the ending it states. A screen reads the run and
 * offers Stop; it never owns either.
 *
 * In memory and per tab. A run is a sequence of requests this tab is making, so
 * a reload ends it — persisting the reading would show a bar for a run nothing
 * is driving.
 */
export const BulkRunProvider = ({ children }: { children: ReactNode }) => {
	const [run, setRun] = useState<ActiveBulkRun | undefined>(undefined);
	// The signal every call of the live run is issued under, so a stop ends the
	// request on the wire instead of waiting for it to come back (#113).
	const controllerRef = useRef<AbortController | undefined>(undefined);
	// Identifies the live run across the awaits below, so a run that ended after
	// the slot was taken from it — by a sign-out — writes nothing back.
	const liveRunRef = useRef<symbol | undefined>(undefined);
	// What is in the slot, read synchronously: two commits landing in one frame
	// both have to see the first of them.
	const liveRequestRef = useRef<BulkRunRequest | undefined>(undefined);
	// The runs a screen is reporting on in place, by token — never a count of
	// claims over runs in general, which any commit could hold against any run.
	const claimsRef = useRef(new Set<symbol>());
	const queryClient = useQueryClient();
	const { pushError, solved } = useErrorBanners();
	const { requestAppointment } = useRoleAppointmentPrompt();
	// The run replays itself once a folder is appointed, so it needs a handle on
	// itself that does not make `start` its own dependency.
	const startRef = useRef<BulkRunContextValue["start"]>(async () => ({
		kind: "ran",
		outcome: { done: 0, failedIds: [], refused: 0, cancelled: false },
	}));

	/** The listings a run changed, and the unread counts it moved. */
	const invalidateAfterRun = useCallback(
		(request: BulkRunRequest, refused: number) => {
			invalidateThreadListQueries(
				queryClient,
				refused > 0
					? EVERY_THREAD_LISTING
					: [
							...threadListCacheKeys([
								...mailboxesTouchedBy(request.action, request.mailboxId),
								...request.targets.flatMap((target) =>
									typeof target === "string" ? [] : [target.mailboxId],
								),
							]),
							OPEN_THREAD,
						],
			);
			void invalidateSidebar(queryClient);
		},
		[queryClient],
	);

	const start = useCallback(
		async (request: BulkRunRequest): Promise<BulkRunStart> => {
			const inFlight = liveRequestRef.current;
			if (inFlight) {
				return {
					kind: "refused",
					reason: bulkRunBusyRefusal(
						inFlight.action.kind,
						inFlight.targets.length,
						inFlight.mailboxLabel,
					),
				};
			}
			const { action, targets } = request;
			const matched = targets.length;
			const token = Symbol("bulk-run");
			const controller = new AbortController();
			controllerRef.current = controller;
			liveRunRef.current = token;
			liveRequestRef.current = request;
			let isShown = false;
			if (request.claimEnding) {
				isShown = true;
				claimsRef.current.add(token);
				request.claimEnding(() => {
					isShown = false;
					claimsRef.current.delete(token);
				});
			}
			setRun({
				action,
				mailboxId: request.mailboxId,
				progress: { done: 0, total: matched },
			});
			const onProgress = (progress: BulkActionProgress) => {
				if (liveRunRef.current !== token) return;
				setRun((held) => held && { ...held, progress });
			};

			// Its chunks are not mutations, so the run holds the app update itself.
			const outcome = await holdUpdates(() =>
				runChunkedAction(
					targets,
					applyBulkAction(queryClient, action, targets),
					onProgress,
					controller.signal,
					// A move or delete call names one folder.
					action.kind === "move" || action.kind === "delete",
				),
			);

			const wanted = wantedOf(action);
			solved(wanted, outcome.takenIds);

			const reportedInPlace = claimsRef.current.delete(token);
			if (liveRunRef.current === token) {
				liveRunRef.current = undefined;
				liveRequestRef.current = undefined;
				setRun(undefined);
			}

			// A provenance refusal is answered by the appointment prompt exactly as
			// it is on the single-row path (#887, #876). Left to the banner it
			// arrives as the API's own sentence — "Appoint one under Settings ›
			// Folder roles" — which asks the user to reassemble a select-all they
			// have already made.
			const refusal = outcome.error
				? isFolderRoleRefusal(outcome.error)
				: undefined;
			if (refusal) {
				// An earlier batch can be done already: a selection spans accounts, and
				// only one of them may miss its folder.
				const unreached = new Set(outcome.failedIds);
				const left = targets.filter((target) =>
					unreached.has(typeof target === "string" ? target : target.id),
				);
				requestAppointment({
					accountId: refusal.accountId,
					role: refusal.role,
					reason: refusal.reason,
					action: { kind: "delete", count: left.length },
					// Not awaited: the wizard or the list's bar shows this run, with its
					// progress and Stop, and the prompt would cover both.
					onAppointed: async () => {
						// A screen that has gone can't hold the ending of the replay back:
						// nobody would release it, and it would never be said.
						const follow = isShown ? request.onReplay : undefined;
						const replay = startRef.current({
							...request,
							targets: left,
							claimEnding: follow && request.claimEnding,
						});
						if (follow) {
							follow(replay, left);
							return;
						}
						void replay.then((replayed) => {
							if (replayed.kind === "refused")
								pushError(runRefusedBanner(action.kind, left.length, replayed));
						});
					},
				});
			} else if (outcome.error && !reportedInPlace) {
				// A screen that shows the run says how it ended and why. A banner would
				// say it twice, and on a phone it lies over the way out.
				const placement = isPlacementRefusal(outcome.error);
				const failure = callFailureBanner(outcome.error);
				pushError({
					...(placement
						? placementRefusalBanner(
								placement,
								matched - outcome.done,
								action.kind === "delete" ? "delete" : "move",
							)
						: {
								...failure,
								// The server refuses a whole batch for one message that is gone,
								// and does so again on a second try.
								detail: isMessageNotFoundError(outcome.error)
									? "Some of this mail is no longer there. Select the mail again to go on."
									: (failure.detail ?? bulkActionFailureDetail(action.kind)),
								title: bulkActionFailureTitle(
									action.kind,
									outcome.done - outcome.refused,
									matched,
									outcome.unconfirmed,
								),
							}),
					unsolved: { wanted, ids: outcome.failedIds },
				});
			}
			// A screen of a run that broke off tells only of the mail it didn't reach.
			const isRefusalSaid =
				reportedInPlace && !outcome.error && !outcome.cancelled;
			if (!refusal && outcome.refused > 0 && !isRefusalSaid) {
				// One banner for the run, not one per chunk: a select-all is walked a
				// hundred ids at a time, and a refusal in each would stack banners
				// until the surface caps them. The count is the run's own total.
				const settled = new Set([...outcome.takenIds, ...outcome.failedIds]);
				pushError({
					...refusedBanner(action.kind, outcome.refused, matched, targets),
					unsolved: {
						wanted,
						ids: targets
							.map((target) =>
								typeof target === "string" ? target : target.id,
							)
							.filter((id) => !settled.has(id)),
					},
				});
			}
			// Nobody is left showing this run, so the ending is said where the user
			// now is. A screen still reporting on it says it in place instead.
			if (!reportedInPlace) {
				request.reportEnding?.(action.kind, matched, outcome);
			}
			invalidateAfterRun(request, outcome.refused);
			return { kind: "ran", outcome };
		},
		[invalidateAfterRun, pushError, solved, queryClient, requestAppointment],
	);
	startRef.current = start;

	const stop = useCallback((mailboxId: string) => {
		if (liveRequestRef.current?.mailboxId !== mailboxId) return;
		controllerRef.current?.abort();
	}, []);

	// A run belongs to the session that started it. Both auth shells gate the
	// whole app on the session, so signing out or switching accounts takes this
	// provider down with the router — and a run left paging past that would go on
	// deleting mail for an account nobody is signed in to.
	useEffect(() => {
		const claims = claimsRef.current;
		return () => {
			controllerRef.current?.abort();
			controllerRef.current = undefined;
			liveRunRef.current = undefined;
			liveRequestRef.current = undefined;
			claims.clear();
		};
	}, []);

	const value = useMemo(() => ({ run, start, stop }), [run, start, stop]);

	return (
		<BulkRunContext.Provider value={value}>{children}</BulkRunContext.Provider>
	);
};

export const useBulkRun = (): BulkRunContextValue => {
	const context = useContext(BulkRunContext);
	if (!context) {
		throw new Error("useBulkRun must be used within a BulkRunProvider");
	}
	return context;
};
