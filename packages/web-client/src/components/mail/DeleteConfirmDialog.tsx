/**
 * The delete confirmation, worded from what the delete will actually do.
 *
 * One component for every list that deletes mail — the mailbox list, the
 * unified inbox and Flagged — so the wording and the refusal cannot drift apart
 * again the way they did between #845 and #855.
 *
 * Four of the outcomes are not confirmations at all. When the account has no
 * Trash or the folder it appointed is gone, the server refuses the delete
 * outright; when the row would be erased inside a Trash nobody ever confirmed,
 * reader does not send it; and when
 * its folder settings could not be read reader cannot say whether a delete
 * moves the mail or erases it. All four refuse and the caller's `onConfirm` is
 * never reached directly. The first three are answered in place — the
 * affirmative control opens the appointment prompt, whose own confirm appoints
 * the folder and then runs this delete. None of them may render as "this
 * folder is not Trash".
 */
import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { ConfirmDialog, formatErrorMessage } from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { type DeleteOutcome, deleteConfirmationCopy } from "../../lib/format";
import { useRoleAppointmentPrompt } from "./RoleAppointmentPromptProvider";

interface DeleteConfirmDialogProps {
	isOpen: boolean;
	/**
	 * The rows the pending delete covers. Carried rather than counted, because
	 * an appointment replays this delete after the dialog has closed — reading
	 * the caller's pending state by then would replay nothing.
	 */
	messageIds: readonly string[];
	/** How many messages to name, when the rows are not held as ids. */
	count?: number;
	outcome: DeleteOutcome;
	/** The account the appointment would be made on, when the rows share one. */
	accountId?: string;
	/** The folder reader files this account's deletes in. */
	trashFolderLabel?: string;
	/** The folder the user appointed, now gone from the mail server. */
	staleFolderLabel?: string;
	/** `unconfirmed`: that guessed folder by id, so the prompt opens on it. */
	guessedMailboxId?: string;
	/** A delete is already in flight, so the confirm cannot be pressed again. */
	isDeleting?: boolean;
	onConfirm: (messageIds: string[]) => void;
	onCancel: () => void;
}

export const DeleteConfirmDialog = ({
	isOpen,
	messageIds,
	count = messageIds.length,
	outcome,
	accountId,
	trashFolderLabel,
	staleFolderLabel,
	guessedMailboxId,
	isDeleting = false,
	onConfirm,
	onCancel,
}: DeleteConfirmDialogProps) => {
	const settings = useQuery({
		...configOperationsGetConfigOptions(),
		enabled: false,
	});
	const { requestAppointment } = useRoleAppointmentPrompt();
	const sent = useRef(false);
	useEffect(() => {
		if (!isOpen) {
			sent.current = false;
			return;
		}
		if (outcome !== "trash" || isDeleting || sent.current) return;
		sent.current = true;
		onConfirm([...messageIds]);
	}, [isOpen, outcome, isDeleting, messageIds, onConfirm]);
	const confirm = () => onConfirm([...messageIds]);
	const copy = deleteConfirmationCopy(count, outcome, {
		trashFolderLabel,
		staleFolderLabel,
	});

	if (
		outcome === "noTrash" ||
		outcome === "staleTrash" ||
		outcome === "unconfirmed"
	) {
		const reason =
			outcome === "noTrash"
				? "none"
				: outcome === "staleTrash"
					? "stale"
					: "unconfirmed";
		return (
			<ConfirmDialog
				isOpen={isOpen}
				{...copy}
				onConfirm={() => {
					// With no account to appoint on, the delete is issued anyway and
					// the server's own 409 opens the prompt naming the account it
					// refused for. Never a control that does nothing.
					if (!accountId) return confirm();
					const replay = [...messageIds];
					onCancel();
					requestAppointment({
						accountId,
						role: "Trash",
						reason,
						action: { kind: "delete", count },
						staleFolderLabel,
						guessedMailboxId,
						onAppointed: async () => onConfirm(replay),
					});
				}}
				onCancel={onCancel}
			/>
		);
	}
	if (outcome === "unavailable") {
		return (
			<ConfirmDialog
				isOpen={isOpen}
				{...copy}
				description={
					settings.error
						? `${copy.description} ${formatErrorMessage(settings.error)}`
						: copy.description
				}
				onConfirm={() => {
					void settings.refetch();
				}}
				onCancel={onCancel}
			/>
		);
	}

	if (outcome === "trash") return null;

	return (
		<ConfirmDialog
			isOpen={isOpen}
			{...copy}
			destructive
			// The confirm holds while the appointment is still arriving: the answer
			// is seconds away and it decides which of two dialogs this is.
			isBusy={isDeleting || outcome === "unknown"}
			onConfirm={confirm}
			onCancel={onCancel}
		/>
	);
};
