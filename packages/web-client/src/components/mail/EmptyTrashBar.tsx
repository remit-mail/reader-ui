import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	ConfirmAction,
} from "@remit/ui";
import { LoaderCircle, Trash, TriangleAlert } from "@remit/ui/icons";
import { useCurrentFolder } from "../../hooks/useCurrentMailboxName";
import { type EmptyTrashStop, useEmptyTrash } from "../../hooks/useEmptyTrash";
import { deleteConfirmationCopy, formatNumber } from "../../lib/format";

const quantified = (count: number): string =>
	count === 1 ? "1 message" : `${formatNumber(count)} messages`;

export interface EmptyTrashConfirmCopy {
	title: string;
	description: string;
	confirmLabel: string;
}

const arrivingSentence = (count: number): string =>
	count === 1
		? "1 more is still on its way and stays."
		: `${formatNumber(count)} more are still on their way and stay.`;

/** The confirmation the button opens, worded for an expunge. */
export const emptyTrashConfirmCopy = (
	count: number,
	arrivingCount = 0,
): EmptyTrashConfirmCopy => ({
	title: "Empty Trash?",
	description: `${quantified(count)} ${count === 1 ? "is" : "are"} erased from the mail server and cannot be restored.${arrivingCount > 0 ? ` ${arrivingSentence(arrivingCount)}` : ""}`,
	confirmLabel: "Empty Trash",
});

export interface EmptyTrashRefusalCopy {
	headline: string;
	body: string;
	actionLabel: string;
}

export interface EmptyTrashRefusalContext {
	/** The real path of the folder Remit guessed, for `unconfirmed`. */
	trashFolderLabel?: string;
	/** The folder that vanished, for `stale`. */
	staleFolderLabel?: string;
}

/**
 * What the strip says when nothing can be erased. `unconfirmed` borrows
 * `deleteConfirmationCopy`'s words so the dialog and this strip cannot drift
 * apart on the one refusal both can raise (#887 F4).
 */
export const emptyTrashRefusalCopy = (
	reason: EmptyTrashStop,
	context: EmptyTrashRefusalContext = {},
): EmptyTrashRefusalCopy => {
	const { trashFolderLabel, staleFolderLabel } = context;

	if (reason === "unconfirmed") {
		const copy = deleteConfirmationCopy(0, "unconfirmed", { trashFolderLabel });
		return {
			headline: copy.title,
			body: copy.description,
			actionLabel: copy.confirmLabel,
		};
	}
	if (reason === "stale") {
		return {
			headline: "Nothing was emptied.",
			body: staleFolderLabel
				? `The folder you chose for Trash — ${staleFolderLabel} — is gone from the mail server.`
				: "The folder you chose for Trash is gone from the mail server.",
			actionLabel: "Pick another folder",
		};
	}
	if (reason === "unread") {
		return {
			headline: "Nothing was emptied.",
			body: "Couldn't read which messages are in Trash.",
			actionLabel: "Try again",
		};
	}
	if (reason === "changed") {
		return {
			headline: "Nothing was emptied.",
			body: "The messages in Trash changed after you were asked.",
			actionLabel: "Ask again",
		};
	}
	if (reason === "arriving") {
		return {
			headline: "Nothing to empty yet.",
			body: "The messages in Trash are still being moved there.",
			actionLabel: "Check again",
		};
	}
	if (reason === "empty") {
		return {
			headline: "Nothing left to empty.",
			body: "There are no messages in Trash.",
			actionLabel: "Check again",
		};
	}
	return {
		headline: "Nothing was emptied.",
		body: "No folder on this account is set as Trash.",
		actionLabel: "Pick a folder",
	};
};

export interface EmptyTrashBarProps extends EmptyTrashRefusalContext {
	/** Messages the open Trash folder still shows. */
	messageCount: number;
	isAsking: boolean;
	/** Messages the question is about. `undefined` while they are being read. */
	countedMessages?: number;
	/** Messages still on their way into Trash, which stay. */
	arrivingMessages?: number;
	/** The question is asked again, as Trash holds other messages by now. */
	hasChanged?: boolean;
	isEmptying: boolean;
	/** Why nothing can be erased, kept until the user acts on it. */
	refusalReason?: EmptyTrashStop;
	onAsk: () => void;
	onCancel: () => void;
	onEmpty: () => void;
	/** The way out of `refusalReason`. */
	onRepair: () => void;
}

/**
 * The Empty Trash strip above the Trash folder's list, and what it says when
 * nothing can be erased (#847). The button always acts: it warns about a folder
 * only after somebody tried to empty it.
 */
export function EmptyTrashBar({
	messageCount,
	isAsking,
	countedMessages,
	arrivingMessages,
	hasChanged = false,
	isEmptying,
	refusalReason,
	trashFolderLabel,
	staleFolderLabel,
	onAsk,
	onCancel,
	onEmpty,
	onRepair,
}: EmptyTrashBarProps) {
	// The folder is empty and nobody is being told anything: there is no verb left
	// to offer. A question, an erase or a refusal outlives the count.
	if (messageCount < 1 && !isAsking && !isEmptying && !refusalReason)
		return null;

	const refusal = refusalReason
		? emptyTrashRefusalCopy(refusalReason, {
				trashFolderLabel,
				staleFolderLabel,
			})
		: undefined;
	const confirm = emptyTrashConfirmCopy(countedMessages ?? 0, arrivingMessages);
	const isReading = countedMessages === undefined;

	return (
		<div className="shrink-0 px-3 pt-2">
			<div className="flex flex-col gap-2 rounded-md border border-border px-3 py-2 [&_button]:min-h-11 desktop:[&_button]:min-h-0">
				{/* Live, so a screen reader says the number when it comes in. */}
				<div
					aria-live="polite"
					className="flex flex-wrap items-center justify-end gap-2"
				>
					{isEmptying ? (
						<p className="flex min-h-11 items-center gap-2 text-sm desktop:min-h-7">
							<LoaderCircle
								className="size-4 shrink-0 animate-spin"
								aria-hidden
							/>
							Emptying Trash… You can leave this folder.
						</p>
					) : (
						<ConfirmAction
							label={confirm.confirmLabel}
							icon={<Trash aria-hidden />}
							description={
								isReading
									? "Counting the messages in Trash…"
									: `${hasChanged ? "The messages in Trash changed. " : ""}${confirm.title} ${confirm.description}`
							}
							confirmLabel={confirm.confirmLabel}
							destructive
							pending={isReading}
							open={isAsking}
							onOpenChange={(open) => (open ? onAsk() : onCancel())}
							onConfirm={onEmpty}
						/>
					)}
				</div>
				{refusal && (
					<Alert className="wrap-anywhere *:[svg]:text-warning">
						<TriangleAlert aria-hidden="true" />
						<AlertTitle>{refusal.headline}</AlertTitle>
						<AlertDescription>
							<div>{refusal.body}</div>
							<Button size="sm" className="mt-2" onClick={onRepair}>
								{refusal.actionLabel}
							</Button>
						</AlertDescription>
					</Alert>
				)}
			</div>
		</div>
	);
}

/** The strip over one open folder, or nothing where that is not Trash. */
export function EmptyTrash({
	accountId,
	mailboxId,
	isListEmpty,
}: {
	accountId: string;
	mailboxId: string;
	/** The whole folder is listed, and there is nothing in it. */
	isListEmpty: boolean;
}) {
	const folder = useCurrentFolder();
	const messageCount = isListEmpty ? 0 : (folder?.messageCount ?? 0);
	const trash = useEmptyTrash({ accountId, mailboxId, messageCount });
	if (!trash.isTrash) return null;
	return (
		<EmptyTrashBar
			messageCount={messageCount}
			isAsking={trash.isAsking}
			countedMessages={trash.countedMessages}
			arrivingMessages={trash.arrivingMessages}
			hasChanged={trash.hasChanged}
			isEmptying={trash.isEmptying}
			refusalReason={trash.stop}
			trashFolderLabel={folder?.fullPath}
			staleFolderLabel={trash.staleFolderLabel}
			onAsk={trash.ask}
			onCancel={trash.cancel}
			onEmpty={trash.empty}
			onRepair={trash.resolve}
		/>
	);
}
