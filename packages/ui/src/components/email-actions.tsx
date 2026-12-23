import type { ComponentType, ReactNode } from "react";
import {
	Archive,
	BadgeCheck,
	Code,
	FolderInput,
	Forward,
	Info,
	Mail,
	MailOpen,
	OctagonAlert,
	Reply,
	ReplyAll,
	ShieldCheck,
	Star,
	Tag,
	Trash,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import { DrawerRow } from "./drawer-row.js";

export interface EmailActionsProps {
	/** Four of the bar's own actions, for an email the bar does not act on. */
	onReply?: () => void;
	onTrash?: () => void;
	/** The email is in Trash, where the action erases it after a question. */
	inTrash?: boolean;
	onArchive?: () => void;
	onMove?: () => void;

	onReplyAll?: () => void;
	onForward?: () => void;
	starred?: boolean;
	onToggleStar?: () => void;
	read?: boolean;
	onToggleRead?: () => void;
	onLabel?: () => void;
	/** The email sits in Spam, so the action takes it out. */
	inSpam?: boolean;
	onToggleSpam?: () => void;
	onDetails?: () => void;
	trusted?: boolean;
	onToggleTrusted?: () => void;
	/** The source shows instead of the email. */
	raw?: boolean;
	onToggleRaw?: () => void;
}

interface Action {
	label: string;
	icon: ReactNode;
	onAct: () => void;
}

const action = (
	onAct: (() => void) | undefined,
	label: string,
	Icon: ComponentType<{ className?: string }>,
	className?: string,
): Action[] =>
	onAct ? [{ label, icon: <Icon className={className} />, onAct }] : [];

/** How many actions share the first line, as wide as the bar's own buttons. */
const FIRST_LINE = 4;

/**
 * Everything to do with one email, in the drawer behind More. The four done
 * most share the first line, so the whole drawer fits without scrolling. An
 * action the host leaves out is not offered.
 */
export function EmailActions(props: EmailActionsProps) {
	const { starred, read, inSpam, inTrash, trusted, raw } = props;
	const answers = [
		...action(props.onReply, "Reply", Reply),
		...action(props.onReplyAll, "Reply all", ReplyAll),
		...action(props.onForward, "Forward", Forward),
		...action(
			props.onToggleStar,
			starred ? "Remove star" : "Star",
			Star,
			cn(starred && "fill-warning text-warning"),
		),
		...action(
			props.onToggleRead,
			read ? "Mark unread" : "Mark read",
			read ? Mail : MailOpen,
		),
	];
	const rows = [
		...answers.slice(FIRST_LINE),
		...action(props.onArchive, "Archive", Archive),
		...action(props.onMove, "Move to folder", FolderInput),
		...action(props.onTrash, inTrash ? "Delete" : "Move to Trash", Trash),
		...action(props.onLabel, "Apply label", Tag),
		...action(
			props.onToggleSpam,
			inSpam ? "Not spam" : "Report spam",
			inSpam ? ShieldCheck : OctagonAlert,
		),
		...action(props.onDetails, "Message details", Info),
		...action(
			props.onToggleTrusted,
			trusted ? "Stop trusting this sender" : "Trust this sender",
			BadgeCheck,
			cn(trusted && "text-success!"),
		),
		...action(
			props.onToggleRaw,
			raw ? "Show formatted" : "Show raw email",
			Code,
		),
	];
	return (
		<>
			<div className="grid grid-cols-4 gap-1 pb-1">
				{answers.slice(0, FIRST_LINE).map(({ label, icon, onAct }) => (
					<button
						key={label}
						type="button"
						onClick={onAct}
						className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-md text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted [&_svg]:size-5"
					>
						{icon}
						{label}
					</button>
				))}
			</div>
			{rows.map(({ label, icon, onAct }) => (
				<DrawerRow key={label} icon={icon} label={label} onClick={onAct} />
			))}
		</>
	);
}
