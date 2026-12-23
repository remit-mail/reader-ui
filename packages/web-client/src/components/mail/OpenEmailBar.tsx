import { messageOperationsDescribeMessageOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	FailureAlert,
	LabelDrawer,
	MoveDrawer,
	ReadingBar,
	type ReadingDrawer,
	useOverlayScope,
} from "@remit/ui";
import { useQuery } from "@tanstack/react-query";
import { useFolderAppointments } from "../../hooks/useArchiveMailbox";
import { useCreateMailbox } from "../../hooks/useCreateMailbox";
import { useEmailActions } from "../../hooks/useEmailActions";
import { useFolderLabelTranslator } from "../../hooks/useFolderLabelTranslator";
import { useAccountFolders, useSidebar } from "../../hooks/useSidebar";
import { useToggleTrusted } from "../../hooks/useToggleTrusted";
import { buildMailboxRoleMap } from "../../lib/folder-roles";
import { formatDatePreset } from "../../lib/format";
import { useMailContext } from "../../lib/mail-context";
import { buildMoveOptions, folderDelimiter } from "../../lib/move-options";
import type { ReplyMode } from "../../routing";
import { useUndoLine } from "./UndoNotice";

type Email = RemitImapThreadMessageResponse;

/** The bar's drawer: what it holds, and which email it is about. */
export interface EmailDrawer {
	open: boolean;
	shows: ReadingDrawer;
	about?: string;
}

interface OpenEmailBarProps {
	/** The email the bar acts on. */
	email: Email;
	/** The email the drawer is about: the bar's own, or one whose More was pressed. */
	about: Email;
	/** Which email the bar acts on is not plain to see, so the bar says it. */
	saysWhich: boolean;
	drawer: EmailDrawer;
	onDrawerChange: (drawer: EmailDrawer) => void;
	onBack: () => void;
	onReply: (mode: ReplyMode, messageId: string) => void;
	onToggleStar: (email: Email) => void;
	/** The emails that show their source. */
	rawIds: ReadonlySet<string>;
	onToggleRaw: (messageId: string) => void;
	/** Opens the message details, which only know the email the address names. */
	onDetails?: () => void;
}

const senderOf = (email: Email) => email.fromName ?? email.fromEmail ?? "?";

const timeOf = ({ sentDate }: Email) =>
	formatDatePreset(
		sentDate,
		new Date(sentDate).toDateString() === new Date().toDateString()
			? "time"
			: "datetime",
	);

/** The bar at the foot of an open email on a phone, on this email's own data. */
export function OpenEmailBar({
	email,
	about,
	saysWhich,
	drawer,
	onDrawerChange,
	onBack,
	onReply,
	onToggleStar,
	rawIds,
	onToggleRaw,
	onDetails,
}: OpenEmailBarProps) {
	const notice = useUndoLine();
	const { accounts } = useMailContext();
	const { labels } = useSidebar();
	const isBarsOwn = about.messageId === email.messageId;

	const onRemoved = (messageIds: string[]) => {
		if (messageIds.includes(email.messageId)) onBack();
	};
	const bar = useEmailActions(email, onRemoved);
	const own = useEmailActions(about, onRemoved);

	const { data: described } = useQuery({
		...messageOperationsDescribeMessageOptions({
			path: { messageId: about.messageId },
		}),
		enabled: drawer.open,
	});
	const sender = described?.envelope.from[0];
	const trusted = sender?.flags?.trusted?.value === true;
	const { toggleTrusted } = useToggleTrusted({ messageId: about.messageId });

	const close = () => onDrawerChange({ ...drawer, open: false });
	const show = (shows: ReadingDrawer, id: string) =>
		onDrawerChange({ open: true, shows, about: id });
	const closeAnd = (act: () => void) => () => {
		close();
		act();
	};
	// On the shared overlay stack, so Escape closes the drawer and not the email.
	useOverlayScope({
		id: "email-drawer",
		open: drawer.open,
		answers: { back: close },
	});

	return (
		<ReadingBar
			from={senderOf(about)}
			actsOn={
				saysWhich ? { from: senderOf(email), at: timeOf(email) } : undefined
			}
			notice={notice}
			onTrash={bar.trash}
			inTrash={bar.inTrash}
			onArchive={bar.archive}
			archiveOff={bar.archiveOff}
			onReply={() => onReply("reply", email.messageId)}
			account={
				accounts.length > 1
					? accounts.find(({ accountId }) => accountId === own.accountId)?.email
					: undefined
			}
			drawer={drawer.shows}
			open={drawer.open}
			onOpen={(shows) => show(shows, email.messageId)}
			onClose={close}
			move={
				own.accountId && (
					<MoveFolders
						key={about.messageId}
						accountId={own.accountId}
						mailboxId={about.mailboxId}
						open={drawer.open}
						onMove={(folderId) => closeAnd(() => own.move(folderId))()}
					/>
				)
			}
			labels={
				<LabelDrawer
					labels={labels.map(({ labelId, name, color }) => ({
						id: labelId,
						name,
						color,
						applied:
							about.labels?.some((label) => label.labelId === labelId) ?? false,
					}))}
					onPick={(labelId) => closeAnd(() => own.applyLabel(labelId))()}
				/>
			}
			more={{
				// The bar already holds these four for its own email.
				...(isBarsOwn
					? {}
					: {
							onReply: closeAnd(() => onReply("reply", about.messageId)),
							onArchive: own.archiveOff ? undefined : closeAnd(own.archive),
							onMove: () => show("move", about.messageId),
							onTrash: closeAnd(own.trash),
							inTrash: own.inTrash,
						}),
				onReplyAll: closeAnd(() => onReply("reply-all", about.messageId)),
				onForward: closeAnd(() => onReply("forward", about.messageId)),
				starred: about.hasStars,
				onToggleStar: closeAnd(() => onToggleStar(about)),
				read: about.isRead,
				// Unread mail that stays open is marked read again.
				onToggleRead: closeAnd(() => {
					own.toggleRead();
					if (about.isRead) onBack();
				}),
				onLabel:
					labels.length > 0 ? () => show("label", about.messageId) : undefined,
				inSpam: own.inSpam,
				onToggleSpam: closeAnd(own.toggleSpam),
				onDetails: isBarsOwn && onDetails ? closeAnd(onDetails) : undefined,
				trusted,
				onToggleTrusted: sender
					? closeAnd(() => toggleTrusted(sender.addressId, trusted))
					: undefined,
				raw: rawIds.has(about.messageId),
				onToggleRaw: closeAnd(() => onToggleRaw(about.messageId)),
			}}
		/>
	);
}

/** The folders of the email's account, once they are here. */
function MoveFolders({
	accountId,
	mailboxId,
	open,
	onMove,
}: {
	accountId: string;
	mailboxId: string;
	open: boolean;
	onMove: (folderId: string) => void;
}) {
	const translator = useFolderLabelTranslator();
	const folderAppointments = useFolderAppointments(accountId);
	const { createFolder } = useCreateMailbox(accountId);
	const {
		folders: mailboxes,
		isPending,
		isError,
		error,
		refetch,
	} = useAccountFolders(accountId);

	if (isPending)
		return (
			<p className="px-3 py-5 text-sm text-muted-foreground">
				Loading folders…
			</p>
		);
	if (isError)
		return (
			<FailureAlert
				title="Couldn't load folders"
				error={error}
				onRetry={() => refetch()}
			/>
		);
	const roles = buildMailboxRoleMap(folderAppointments);
	return (
		<MoveDrawer
			folders={buildMoveOptions({
				mailboxes,
				folderAppointments,
				currentMailboxId: mailboxId,
				translator,
			}).map((folder) => ({ ...folder, role: roles.get(folder.id) }))}
			delimiter={folderDelimiter(mailboxes)}
			open={open}
			onMove={onMove}
			onCreateFolder={createFolder}
		/>
	);
}
