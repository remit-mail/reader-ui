/**
 * Emptying the open Trash folder. Nobody can bring that mail back, so a press
 * first asks the server how many messages it would erase. The answer carries a
 * confirmation that stands for exactly those messages, and only they are erased.
 * Mail that comes in later stays, on Try again too.
 *
 * The server also decides whether the folder is Trash at all: it refuses one
 * that nobody confirmed, and the strip offers the way out.
 */
import {
	configOperationsGetConfigOptions,
	trashOperationsGetTrashQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	trashOperationsEmptyTrash,
	trashOperationsGetTrash,
} from "@remit/api-http-client/sdk.gen.ts";
import {
	useMutation,
	useMutationState,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import { useRoleAppointmentPrompt } from "../components/mail/RoleAppointmentPromptProvider";
import { useErrorBanners } from "../components/ui/error-banner-context";
import {
	type FolderRoleRefusalReason,
	isFolderRoleRefusal,
} from "../components/ui/folder-role-refusal";
import { codedApiErrorBody } from "../lib/api";
import { mayHaveHappened } from "../lib/error-classifier";
import { invalidateSidebar } from "../lib/sidebar";
import {
	invalidateThreadListQueries,
	threadListCacheKeys,
} from "../lib/thread-list-cache";
import { readTrashByAccount, useTrashByAccount } from "./useArchiveMailbox";

/** Why there is no question to answer. */
export type EmptyTrashStop =
	| FolderRoleRefusalReason
	| "unread"
	| "empty"
	| "arriving"
	| "changed";

/** Trash holds other messages than the ones asked about, and nothing was erased. */
const isTrashChanged = (error: unknown): boolean =>
	codedApiErrorBody(error)?.code === "trash_changed";

interface UseEmptyTrashOptions {
	accountId: string;
	/** The open folder. A caller shows another one under another key. */
	mailboxId: string;
}

export const useEmptyTrash = ({
	accountId,
	mailboxId,
}: UseEmptyTrashOptions) => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const { requestAppointment } = useRoleAppointmentPrompt();
	const { trashByAccount } = useTrashByAccount();
	const trash = trashByAccount.get(accountId);
	const [asked, setAsked] = useState(false);
	const path = { accountId };

	const { data, error, isFetching, refetch } = useQuery({
		queryKey: trashOperationsGetTrashQueryKey({ path }),
		queryFn: async ({ signal }) => {
			const { data: contents } = await trashOperationsGetTrash({
				path,
				signal,
				throwOnError: true,
			});
			// The answer names no folder. Read after it, the roles tell whether it
			// was about this one. A read that began before it would be too old.
			const roles = configOperationsGetConfigOptions();
			await queryClient.cancelQueries({ queryKey: roles.queryKey });
			await queryClient.fetchQuery({ ...roles, staleTime: 0 });
			// Without one the server erases everything, whatever was asked.
			if (!contents.confirmation)
				throw new Error("The server gave no confirmation for Trash");
			return contents;
		},
		// Read on a press only, so the number is never older than its question.
		enabled: false,
		gcTime: 0,
		networkMode: "always",
	});

	// An erase can take a minute. It is kept with the app's other writes, so
	// whoever leaves the folder still finds out how it goes when they are back.
	const mutationKey = ["empty-trash", accountId, mailboxId];
	const attempt = useMutationState({
		filters: { mutationKey },
		select: ({ state }) => state,
	}).at(-1);
	const forgetAttempt = () => {
		const mutations = queryClient.getMutationCache();
		for (const one of mutations.findAll({ mutationKey })) mutations.remove(one);
	};

	const { mutate } = useMutation({
		mutationKey,
		mutationFn: (confirmation: string) =>
			trashOperationsEmptyTrash({
				path,
				query: { confirmation },
				throwOnError: true,
			}),
		networkMode: "always",
		onError: (failure, confirmation) => {
			if (isTrashChanged(failure) || isFolderRoleRefusal(failure)) return;
			const unsure = mayHaveHappened(failure);
			pushError({
				title: unsure
					? "Trash may not have been emptied"
					: "Couldn't empty Trash",
				detail: unsure
					? "Some messages may be erased already. Trying again erases only the same messages."
					: "Nothing was erased.",
				error: failure,
				onRetry: () => send(confirmation),
			});
		},
		onSettled: () => {
			invalidateThreadListQueries(
				queryClient,
				threadListCacheKeys([mailboxId]),
			);
			void invalidateSidebar(queryClient);
		},
	});

	const read = () => {
		setAsked(true);
		void refetch();
	};

	/** The one place that erases. */
	const send = (confirmation: string) =>
		mutate(confirmation, {
			// Runs only while the folder is open: there is someone to ask.
			onError: (failure) => {
				if (isTrashChanged(failure)) read();
			},
		});

	const ask = () => {
		forgetAttempt();
		read();
	};

	const cancel = () => {
		forgetAttempt();
		setAsked(false);
	};

	const hasChanged = isTrashChanged(attempt?.error);

	const stopReason = (): EmptyTrashStop | undefined => {
		if (!asked)
			return (
				isFolderRoleRefusal(attempt?.error)?.reason ??
				(hasChanged ? "changed" : undefined)
			);
		if (isFetching) return undefined;
		if (error) return isFolderRoleRefusal(error)?.reason ?? "unread";
		if (data?.messageCount !== 0) return undefined;
		return data.arrivingCount > 0 ? "arriving" : "empty";
	};
	const stop = stopReason();
	/** What the question is about, once it is read. */
	const counted = asked && !isFetching && !error ? data : undefined;

	return {
		/** The open folder is the account's Trash, or was when a press was refused. */
		isTrash: trash?.mailboxId === mailboxId || stop !== undefined,
		/** The folder the user chose, where it is gone. */
		staleFolderLabel: trash?.staleFolderPath,
		isAsking: asked && stop === undefined,
		countedMessages: counted?.messageCount,
		/** The question is asked again, about other messages than the last time. */
		hasChanged,
		stop,
		isEmptying: attempt?.status === "pending",
		ask,
		cancel,
		empty: () => {
			if (!counted) return;
			setAsked(false);
			send(counted.confirmation);
		},
		/** The way out of `stop`. */
		resolve: () => {
			if (stop !== "none" && stop !== "stale" && stop !== "unconfirmed") {
				ask();
				return;
			}
			requestAppointment({
				accountId,
				role: "Trash",
				reason: stop,
				action: { kind: "emptyTrash" },
				// The question follows, unless another folder was picked.
				onAppointed: async () => {
					const appointed = readTrashByAccount(queryClient).get(accountId);
					if (appointed?.mailboxId === mailboxId) ask();
					else cancel();
				},
			});
		},
	};
};
