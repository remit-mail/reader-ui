import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";
import { readTrashByAccount } from "../../hooks/useArchiveMailbox";
import { useDeleteOutcome } from "../../hooks/useDeleteOutcome";
import { type DeleteTarget, deleteOutcomeFor } from "../../lib/format";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

export interface DeleteConfirmRequest {
	/** Where the rows are filed, which is what words the question. */
	targets: readonly DeleteTarget[];
	/** How many messages the delete covers; a search matches more than its rows. */
	count: number;
	/** Sends the delete. Not called when the user turns it down. */
	onConfirm: () => void;
}

interface DeleteConfirmContextValue {
	confirmDelete: (request: DeleteConfirmRequest) => void;
}

const DeleteConfirmContext = createContext<
	DeleteConfirmContextValue | undefined
>(undefined);

const RequestedDelete = ({
	request,
	onAskAgain,
	onClose,
}: {
	request: DeleteConfirmRequest;
	onAskAgain: () => void;
	onClose: () => void;
}) => {
	const queryClient = useQueryClient();
	const { outcome, guessedMailboxId } = useDeleteOutcome(request.targets);
	return (
		<DeleteConfirmDialog
			isOpen
			messageIds={[]}
			count={request.count}
			outcome={outcome}
			accountId={
				request.targets.find((target) => target.mailboxId === guessedMailboxId)
					?.accountId
			}
			guessedMailboxId={guessedMailboxId}
			onConfirm={() => {
				// The rows can span accounts, and an appointment settles one of them.
				const remaining = deleteOutcomeFor({
					targets: request.targets,
					trashByAccount: readTrashByAccount(queryClient),
					hasAppointments: true,
					isError: false,
				});
				if (remaining === "unconfirmed") {
					onAskAgain();
					return;
				}
				onClose();
				request.onConfirm();
			}}
			onCancel={onClose}
		/>
	);
};

/**
 * Asks before a delete erases mail, for every control that has no dialog of its
 * own: the reading pane's toolbar and menus, a swipe, and the selection wizard.
 * Mounted once at the root, so a new delete control asks without adding one.
 */
export const DeleteConfirmProvider = ({
	children,
}: {
	children: ReactNode;
}) => {
	const [request, setRequest] = useState<DeleteConfirmRequest | null>(null);
	const value = useMemo(() => ({ confirmDelete: setRequest }), []);

	return (
		<DeleteConfirmContext.Provider value={value}>
			{children}
			{request && (
				<RequestedDelete
					request={request}
					onAskAgain={() => setRequest(request)}
					onClose={() => setRequest(null)}
				/>
			)}
		</DeleteConfirmContext.Provider>
	);
};

export const useDeleteConfirm = (): DeleteConfirmContextValue => {
	const context = useContext(DeleteConfirmContext);
	if (!context) {
		throw new Error(
			"useDeleteConfirm must be used within a DeleteConfirmProvider",
		);
	}
	return context;
};
