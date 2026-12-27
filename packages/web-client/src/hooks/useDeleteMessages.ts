import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useDeleteConfirm } from "../components/mail/DeleteConfirmProvider";
import { useRoleAppointmentPrompt } from "../components/mail/RoleAppointmentPromptProvider";
import { useErrorBanners } from "../components/ui/error-banner-context";
import type { PushErrorInput } from "../components/ui/error-banners";
import { isFolderRoleRefusal } from "../components/ui/folder-role-refusal";
import {
	isPlacementRefusal,
	placementRefusalBanner,
} from "../components/ui/placement-refusal";
import {
	callFailureBanner,
	callFailureReason,
	refusedDeleteBanner,
	unconfirmedTitle,
} from "../lib/bulk-action-copy";
import {
	asRetry,
	type BulkActionTarget,
	runChunkedMutation,
} from "../lib/bulk-actions";
import { sendDelete } from "../lib/delete-call";
import { mayHaveHappened } from "../lib/error-classifier";
import {
	deleteExpunges,
	deleteOutcomeFor,
	formatNumber,
	markErased,
} from "../lib/format";
import { accountOfMailbox, invalidateSidebar } from "../lib/sidebar";
import {
	cancelThreadListQueries,
	EVERY_THREAD_LISTING,
	invalidateThreadListQueries,
	OPEN_THREAD,
	patchThreadListQueries,
	restoreThreadListQueries,
	snapshotThreadListQueries,
	type ThreadMutationContext,
	threadListCacheKeys,
} from "../lib/thread-list-cache";
import { waitOnce } from "../lib/wait-once";
import { readTrashByAccount } from "./useArchiveMailbox";

/**
 * How a list hands its rows over to be deleted, each with the folder it was in.
 * `eraseConfirmed` says its own dialog already asked about erasing them, so they
 * are not asked about again. Answers with the mail that the server refused to
 * delete, which is where it was.
 */
export type OnDeleteMessages = (
	targets: PlacedTarget[],
	eraseConfirmed?: boolean,
) => Promise<string[]>;

export interface PlacedTarget extends BulkActionTarget {
	/**
	 * The folder the person opened the mail in (`asOpened`). `mailboxId` is where the
	 * app knows it to be by now, which says whether the mail is in Trash already.
	 */
	seenIn?: string;
	/** The folder the person first saw it in, also after a delete that was refused. */
	firstSeenIn?: string;
}

/** Mail to delete. A press can come before the folders, which say whose it is. */
type DeleteRequest = Omit<PlacedTarget, "accountId"> &
	Partial<Pick<PlacedTarget, "accountId">>;

const hasAccount = (request: DeleteRequest): request is PlacedTarget =>
	request.accountId !== undefined;

/** Mail that moves to Trash does so only from the folder it was opened in. */
const fromSeen = ({ seenIn, ...target }: PlacedTarget): BulkActionTarget =>
	target.permanent || !seenIn ? target : { ...target, mailboxId: seenIn };

const couldNotDelete = (count: number): string =>
	count > 1
		? `Couldn't delete ${formatNumber(count)} messages`
		: "Couldn't delete this message";

interface UseDeleteMessagesOptions {
	mailboxId: string;
	threadId?: string;
	/**
	 * Called once the optimistic removal has been applied. Use this to
	 * navigate away from a now-empty thread (e.g. clear `selectedMessageId`)
	 * before the server response arrives.
	 */
	onAfterOptimisticRemove?: (messageIds: string[]) => void;
}

/**
 * Pure helper: drop the messages in `messageIds` from a single page's items.
 *
 * Exported so the optimistic-removal math can be exercised without rendering
 * React. Other identity is preserved — only items whose `messageId` is in
 * the set are removed.
 */
export const removeMessagesFromItems = (
	items: RemitImapThreadMessageResponse[],
	messageIds: Set<string>,
): RemitImapThreadMessageResponse[] =>
	items.filter((item) => !messageIds.has(item.messageId));

export const useDeleteMessages = ({
	mailboxId,
	threadId,
	onAfterOptimisticRemove,
}: UseDeleteMessagesOptions) => {
	const queryClient = useQueryClient();
	const { pushError, solved } = useErrorBanners();
	const { requestAppointment } = useRoleAppointmentPrompt();
	const { confirmDelete } = useDeleteConfirm();

	const { mutateAsync, isPending } = useMutation({
		mutationFn: (targets: BulkActionTarget[]) =>
			sendDelete(
				queryClient,
				targets.map((target) => target.id),
				targets[0],
			),
		onMutate: async (variables): Promise<ThreadMutationContext> => {
			const messageIds = new Set(variables.map((target) => target.id));

			// Every mailbox the deleted messages live in, plus the unified
			// cross-account listing that backs the unified inbox — deleting from it
			// has to remove the row there too, not only from the per-mailbox lists
			// (#140, part of #149).
			const listPrefixes = threadListCacheKeys(
				variables.map((target) => target.mailboxId),
				threadId,
			);

			await cancelThreadListQueries(queryClient, listPrefixes);

			const previousThreadsList = snapshotThreadListQueries(
				queryClient,
				listPrefixes,
			);

			patchThreadListQueries(queryClient, listPrefixes, (items) =>
				removeMessagesFromItems(items, messageIds),
			);

			onAfterOptimisticRemove?.(Array.from(messageIds));

			return {
				listPrefixes,
				previousThreadsList,
			};
		},
		onError: (_err, _vars, context) => {
			if (!context) return;
			restoreThreadListQueries(queryClient, context.previousThreadsList);
		},
		onSettled: (data, _err, _vars, context) => {
			if (!context) return;
			invalidateThreadListQueries(
				queryClient,
				data && data.failureCount > 0
					? EVERY_THREAD_LISTING
					: [...context.listPrefixes, OPEN_THREAD],
			);
		},
	});

	const send = useCallback(
		async function send(targets: BulkActionTarget[]): Promise<string[]> {
			const byId = new Map(targets.map((target) => [target.id, target]));
			const rowsOf = (ids: readonly string[]) =>
				ids.map((id) => {
					const target = byId.get(id);
					if (!target) throw new Error("Missing original delete target");
					return target;
				});
			/** Names all the run didn't reach, not only the call that failed. */
			const failureOf = (
				error: unknown,
				left: BulkActionTarget[],
			): PushErrorInput => {
				const placement = isPlacementRefusal(error);
				const ids = left.map((target) => target.id);
				return {
					...(placement
						? placementRefusalBanner(placement, left.length, "delete")
						: {
								...callFailureBanner(error),
								title: mayHaveHappened(error)
									? unconfirmedTitle("delete", left.length)
									: couldNotDelete(left.length),
								target: ids.join(","),
								onRetry: () => void send(left.map(asRetry)),
							}),
					unsolved: {
						wanted: "filed",
						ids,
						forRest: (rest) => failureOf(error, rowsOf(rest)),
					},
				};
			};
			const reportFailure = (error: unknown, left: BulkActionTarget[]) => {
				// A provenance refusal is answered by the prompt, not by a banner: the
				// generic banner is suppressed for this one error, and every other
				// failure keeps today's. The refused chunk is not what the user asked
				// for, so the appointment's confirm replays the whole selection (#887).
				const refusal = isFolderRoleRefusal(error);
				if (refusal) {
					requestAppointment({
						accountId: refusal.accountId,
						role: refusal.role,
						reason: refusal.reason,
						action: { kind: "delete", count: targets.length },
						onAppointed: async () => {
							await send(targets);
						},
					});
					return;
				}
				pushError(failureOf(error, left));
			};

			let refused = 0;
			const refusedIds: string[] = [];
			const settled = new Set<string>();
			// A run stops at its first failed call. Once `permanent` is set, each
			// folder has its own run.
			const folderOf = ({ permanent, mailboxId }: BulkActionTarget) =>
				permanent === undefined ? undefined : mailboxId;
			for (const folder of new Set(targets.map(folderOf))) {
				const outcome = await runChunkedMutation(
					targets.filter((target) => folderOf(target) === folder),
					(ids) => mutateAsync(rowsOf(ids)),
				);
				refused += outcome.refused;
				const { takenIds, failedIds } = outcome;
				for (const id of [...takenIds, ...failedIds]) settled.add(id);
				if (takenIds.length > 0) solved("filed", [...takenIds, threadId]);
				if (outcome.error !== undefined)
					reportFailure(outcome.error, rowsOf(failedIds));
				if (isPlacementRefusal(outcome.error)) refusedIds.push(...failedIds);
			}
			const leftIds = [...byId.keys()].filter((id) => !settled.has(id));
			// Rows whose placement changed under the delete were never claimed
			// (imap-mutations R3). `onSettled` brings them back, and this says why, so
			// the button doesn't look dead (#1229).
			if (refused > 0)
				pushError({
					...refusedDeleteBanner(refused, targets.length, targets),
					unsolved: { wanted: "filed", ids: leftIds },
				});
			void invalidateSidebar(queryClient);
			return [...refusedIds, ...leftIds];
		},
		[mutateAsync, pushError, solved, threadId, queryClient, requestAppointment],
	);

	const deletePlaced = useCallback(
		async (
			targets: PlacedTarget[],
			eraseConfirmed: boolean,
			openedIn: string,
		): Promise<string[]> => {
			if (targets.length === 0) return [];
			if (eraseConfirmed)
				return send(markErased(targets, readTrashByAccount(queryClient)));
			// A swipe only ever moves mail to Trash. The server leaves a row alone that
			// is there already, or in another folder by now, so there is nothing to ask.
			if (targets.every(({ permanent }) => permanent === false))
				return send(targets);
			const trashByAccount = readTrashByAccount(queryClient);
			// Mail that was opened in another folder can be in Trash by now, and a
			// conversation can hold a message that is. That is where this delete sends
			// mail, so it stays there, and leaves the screen like the rest.
			const staysInTrash = (target: PlacedTarget) =>
				target.mailboxId === trashByAccount.get(target.accountId)?.mailboxId &&
				(target.mailboxId !== openedIn ||
					target.mailboxId !== (target.firstSeenIn ?? openedIn));
			const rows = targets.filter((target) => !staysInTrash(target));
			const leaveInTrash = () => {
				const left = targets.filter(staysInTrash);
				if (left.length === 0) return;
				const ids = left.map(({ id }) => id);
				// The folder it was opened in can still list it.
				const lists = threadListCacheKeys([
					openedIn,
					...left.map(({ firstSeenIn }) => firstSeenIn ?? openedIn),
				]);
				patchThreadListQueries(queryClient, lists, (items) =>
					items.filter(
						(item) =>
							!left.some(
								({ id, mailboxId }) =>
									id === item.messageId && mailboxId !== item.mailboxId,
							),
					),
				);
				invalidateThreadListQueries(queryClient, lists);
				solved("filed", ids);
				onAfterOptimisticRemove?.(ids);
			};
			if (rows.length === 0) {
				leaveInTrash();
				return [];
			}
			const outcome = deleteOutcomeFor({
				targets: rows,
				trashByAccount,
				hasAppointments: true,
				isError: false,
			});
			if (!deleteExpunges(outcome)) {
				// The folder on screen goes first: its row leaves at once.
				const isOnScreen = (row: BulkActionTarget) =>
					row.mailboxId === openedIn;
				leaveInTrash();
				return send(
					rows
						.map(fromSeen)
						.sort((a, b) => Number(isOnScreen(b)) - Number(isOnScreen(a))),
				);
			}
			confirmDelete({
				targets: rows,
				onConfirm: () => {
					leaveInTrash();
					void send(
						markErased(rows, readTrashByAccount(queryClient)).map(fromSeen),
					);
				},
			});
			return [];
		},
		[send, solved, queryClient, confirmDelete, onAfterOptimisticRemove],
	);

	/** `openedIn` is the folder the mail was opened in, where only that mail says it. */
	const deleteMessages = useCallback(
		async function run(
			requests: DeleteRequest[],
			eraseConfirmed = false,
			openedIn = mailboxId,
		): Promise<string[]> {
			if (requests.every(hasAccount))
				return deletePlaced(requests, eraseConfirmed, openedIn);
			const ids = requests.map(({ id }) => id);
			const findAccounts = () =>
				Promise.all(
					requests.map(async (request) => ({
						...request,
						accountId:
							request.accountId ??
							(await accountOfMailbox(queryClient, request.mailboxId)),
					})),
				);
			return waitOnce(
				queryClient,
				["delete-needs-account", ids],
				findAccounts,
			).then(
				(wait) =>
					wait ? deletePlaced(wait.loaded, eraseConfirmed, openedIn) : [],
				(error) => {
					pushError({
						title: couldNotDelete(ids.length),
						detail: callFailureReason(error),
						error,
						target: ids.join(","),
						onRetry: () => void run(requests, eraseConfirmed, openedIn),
						unsolved: { wanted: "filed", ids },
					});
					return [];
				},
			);
		},
		[deletePlaced, queryClient, pushError, mailboxId],
	);

	return { deleteMessages, isPending };
};
