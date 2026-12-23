/**
 * Emptying the open Trash folder. Nobody can bring that mail back, so it erases
 * only the messages that were read before the question and counted in it. Mail
 * that comes in later stays, on Try again too.
 *
 * The server does not check which folder a permanent delete empties, so every
 * press reads the account's folder roles again. A Trash that nobody confirmed is
 * refused here.
 */
import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useBulkRun } from "../components/mail/BulkRunProvider";
import { useRoleAppointmentPrompt } from "../components/mail/RoleAppointmentPromptProvider";
import { useErrorBanners } from "../components/ui/error-banner-context";
import type { FolderRoleRefusalReason } from "../components/ui/folder-role-refusal";
import { BULK_RUN_BUSY, runEndingBanner } from "../lib/bulk-action-copy";
import { type DeleteOutcome, deleteOutcomeFor } from "../lib/format";
import { useTrashByAccount } from "./useArchiveMailbox";
import { readMatchIds } from "./useMatchSample";

/** Why nothing can be erased: the folder's role, or what reading it gave. */
export type EmptyTrashStop = FolderRoleRefusalReason | "unread" | "empty";

const ROLE_REFUSALS: Partial<Record<DeleteOutcome, FolderRoleRefusalReason>> = {
	noTrash: "none",
	staleTrash: "stale",
	unconfirmed: "unconfirmed",
};

interface UseEmptyTrashOptions {
	accountId: string;
	/** The open folder. A caller shows another one under another key. */
	mailboxId: string;
	mailboxLabel?: string;
}

export const useEmptyTrash = ({
	accountId,
	mailboxId,
	mailboxLabel,
}: UseEmptyTrashOptions) => {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const { requestAppointment } = useRoleAppointmentPrompt();
	const { run, start } = useBulkRun();
	const appointments = useTrashByAccount();
	const trash = appointments.trashByAccount.get(accountId);
	const [asked, setAsked] = useState(false);

	const {
		data: ids,
		isFetching,
		isError,
		refetch,
	} = useQuery({
		queryKey: ["trash-contents", accountId, mailboxId],
		queryFn: async ({ signal }) => {
			await queryClient.fetchQuery({
				...configOperationsGetConfigOptions(),
				staleTime: 0,
			});
			return readMatchIds(mailboxId, {}, signal);
		},
		// Read on a press only, so the number is never older than its question.
		enabled: false,
		gcTime: 0,
	});

	const outcome = deleteOutcomeFor({
		targets: [{ accountId, mailboxId }],
		...appointments,
	});

	const stopReason = (): EmptyTrashStop | undefined => {
		if (!asked || isFetching) return undefined;
		if (isError) return "unread";
		return ROLE_REFUSALS[outcome] ?? (ids?.length === 0 ? "empty" : undefined);
	};
	const stop = stopReason();

	/** The one place that sends it. The ids go nowhere else. */
	const send = async (messageIds: readonly string[]): Promise<void> => {
		const started = await start({
			action: { kind: "delete" },
			mailboxId,
			mailboxLabel,
			matched: messageIds.length,
			source: {
				kind: "targets",
				targets: messageIds.map((id) => ({
					id,
					mailboxId,
					accountId,
					permanent: true,
				})),
			},
			reportEnding: (kind, matched, ending) => {
				const banner = runEndingBanner(kind, matched, ending, "permanent");
				if (banner) pushError(banner);
			},
		});
		if (started.kind === "refused")
			pushError({
				title: "Couldn't empty Trash",
				detail: started.reason,
				reportDetail: BULK_RUN_BUSY,
			});
	};

	const ask = () => {
		setAsked(true);
		void refetch();
	};

	return {
		/** The open folder is the account's Trash, or was when a press was refused. */
		isTrash: trash?.mailboxId === mailboxId || stop !== undefined,
		/** The folder the user chose, where it is gone. */
		staleFolderLabel: trash?.staleFolderPath,
		isAsking: asked && stop === undefined,
		/** The messages the question is about, once they are all read. */
		ids: isFetching ? undefined : ids,
		stop,
		isDeleting: run?.mailboxId === mailboxId && run.action.kind === "delete",
		ask,
		cancel: () => setAsked(false),
		empty: () => {
			if (!ids || isFetching || outcome !== "permanent") return;
			setAsked(false);
			void send(ids);
		},
		/** The way out of `stop`. */
		resolve: () => {
			if (stop === undefined || stop === "unread" || stop === "empty") {
				ask();
				return;
			}
			requestAppointment({
				accountId,
				role: "Trash",
				reason: stop,
				action: { kind: "emptyTrash" },
				// The folder's own question follows, once it is the confirmed Trash.
				onAppointed: async () => {},
			});
		},
	};
};
