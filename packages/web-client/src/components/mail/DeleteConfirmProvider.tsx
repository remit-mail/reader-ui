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
import { readTrashByAccount } from "../../hooks/useArchiveMailbox";
import { useDeleteOutcome } from "../../hooks/useDeleteOutcome";
import {
	type DeleteTarget,
	deleteOutcomeFor,
	isInConfirmedTrash,
} from "../../lib/format";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

export interface DeleteConfirmRequest {
	/** The rows to delete. Where they are filed is what words the question. */
	targets: readonly DeleteTarget[];
	/** Their conversation. Nothing is asked or sent while another one is open. */
	threadId?: string;
	/** Sends the delete. Not called when the user turns it down. */
	onConfirm: () => void;
}

/** A request being asked about, and the rows an earlier answer agreed to erase. */
interface AskedDelete extends DeleteConfirmRequest {
	agreed?: readonly DeleteTarget[];
}

interface DeleteConfirmContextValue {
	confirmDelete: (request: DeleteConfirmRequest) => void;
	/** Says which conversation is on screen, if any. */
	setOpenThread: (threadId: string | undefined) => void;
}

const DeleteConfirmContext = createContext<
	DeleteConfirmContextValue | undefined
>(undefined);

const RequestedDelete = ({
	request,
	isElsewhere,
	onAskAgain,
	onClose,
}: {
	request: AskedDelete;
	isElsewhere: (request: AskedDelete) => boolean;
	onAskAgain: (agreed: readonly DeleteTarget[]) => void;
	onClose: () => void;
}) => {
	const queryClient = useQueryClient();
	const { outcome, guessedMailboxId } = useDeleteOutcome(request.targets);
	// A permanent delete asks about every row. A folder prompt asks about the
	// rows in the folder it names, on top of what an earlier prompt settled.
	const agreed =
		outcome === "permanent"
			? request.targets
			: [
					...(request.agreed ?? []),
					...request.targets.filter(
						(target) => target.mailboxId === guessedMailboxId,
					),
				];
	return (
		<DeleteConfirmDialog
			isOpen
			messageIds={[]}
			count={request.targets.length}
			outcome={outcome}
			accountId={
				request.targets.find((target) => target.mailboxId === guessedMailboxId)
					?.accountId
			}
			guessedMailboxId={guessedMailboxId}
			onConfirm={() => {
				// The folder prompt can be answered after the person has gone on.
				if (isElsewhere(request)) return;
				// An appointment settles one account, and the rows can span several. It
				// can also pick a folder that already holds some of them. Any row that
				// would be erased without having been asked about is asked about now.
				const trashNow = readTrashByAccount(queryClient);
				const settled = new Set(agreed);
				const remaining = deleteOutcomeFor({
					targets: request.targets,
					trashByAccount: trashNow,
					hasAppointments: true,
					isError: false,
				});
				if (
					remaining === "unconfirmed" ||
					request.targets.some(
						(target) =>
							isInConfirmedTrash(target, trashNow) && !settled.has(target),
					)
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
	const openThread = useRef<string>(undefined);
	const isElsewhere = useCallback(
		({ threadId }: AskedDelete) =>
			threadId !== undefined &&
			openThread.current !== undefined &&
			openThread.current !== threadId,
		[],
	);
	const value = useMemo<DeleteConfirmContextValue>(
		() => ({
			confirmDelete: (asked) => {
				if (!isElsewhere(asked)) setRequest(asked);
			},
			setOpenThread: (threadId) => {
				openThread.current = threadId;
				setRequest((asked) => (asked && isElsewhere(asked) ? null : asked));
			},
		}),
		[isElsewhere],
	);

	return (
		<DeleteConfirmContext.Provider value={value}>
			{children}
			{request && (
				<RequestedDelete
					request={request}
					isElsewhere={isElsewhere}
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
