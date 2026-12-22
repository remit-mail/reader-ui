import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";
import {
	readTrashByAccount,
	useTrashByAccount,
} from "../../hooks/useArchiveMailbox";
import { useDeleteOutcome } from "../../hooks/useDeleteOutcome";
import {
	type DeleteTarget,
	deleteOutcomeFor,
	type TrashResolution,
} from "../../lib/format";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

export interface DeleteConfirmRequest {
	/** Where the rows are filed, which is what words the question. */
	targets: readonly DeleteTarget[];
	/** How many messages the delete covers; a search matches more than its rows. */
	count: number;
	/** Sends the delete. Not called when the user turns it down. */
	onConfirm: () => void;
}

/** A request being asked about, and the rows already agreed to be erased. */
interface AskedDelete extends DeleteConfirmRequest {
	agreed?: ReadonlySet<DeleteTarget>;
}

interface DeleteConfirmContextValue {
	confirmDelete: (request: DeleteConfirmRequest) => void;
}

const DeleteConfirmContext = createContext<
	DeleteConfirmContextValue | undefined
>(undefined);

const rowsInTrash = (
	targets: readonly DeleteTarget[],
	trashByAccount: ReadonlyMap<string, TrashResolution>,
): DeleteTarget[] =>
	targets.filter(
		({ accountId, mailboxId }) =>
			accountId !== undefined &&
			trashByAccount.get(accountId)?.mailboxId === mailboxId,
	);

const RequestedDelete = ({
	request,
	onAskAgain,
	onClose,
}: {
	request: AskedDelete;
	onAskAgain: (agreed: ReadonlySet<DeleteTarget>) => void;
	onClose: () => void;
}) => {
	const queryClient = useQueryClient();
	const { trashByAccount } = useTrashByAccount();
	const { outcome, guessedMailboxId } = useDeleteOutcome(request.targets);
	// A plain permanent delete names every row. A folder prompt names one folder,
	// so what an earlier answer agreed to still stands and nothing joins it.
	const agreed =
		(outcome === "permanent" ? undefined : request.agreed) ??
		new Set(rowsInTrash(request.targets, trashByAccount));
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
				// The rows can span accounts, and an appointment settles one of them. It
				// can also pick a folder that already holds some of the rows, which
				// would then be erased although the prompt spoke of moving mail.
				const trashNow = readTrashByAccount(queryClient);
				const remaining = deleteOutcomeFor({
					targets: request.targets,
					trashByAccount: trashNow,
					hasAppointments: true,
					isError: false,
				});
				if (
					remaining === "unconfirmed" ||
					rowsInTrash(request.targets, trashNow).some((row) => !agreed.has(row))
				) {
					onAskAgain(agreed);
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
	const [request, setRequest] = useState<AskedDelete | null>(null);
	const value = useMemo(() => ({ confirmDelete: setRequest }), []);

	return (
		<DeleteConfirmContext.Provider value={value}>
			{children}
			{request && (
				<RequestedDelete
					request={request}
					onAskAgain={(agreed) => setRequest({ ...request, agreed })}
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
