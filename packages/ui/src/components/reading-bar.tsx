import type { ReactNode } from "react";
import { Archive, Ellipsis, FolderInput, Reply, Trash } from "../icons.js";
import { EmailActions, type EmailActionsProps } from "./email-actions.js";
import { MoveDrawer, type MoveDrawerProps } from "./move-drawer.js";
import { PhoneBar } from "./phone-bar.js";

export interface ReadingBarProps {
	/** What the drawer is about, as its title: "Email from Print shop" or "3 emails". */
	about: string;
	onTrash: () => void;
	/** The email is in Trash, where the button erases it after a question. */
	inTrash?: boolean;
	onArchive: () => void;
	/** Why archiving is off, as the button's own word: it stays, and explains itself. */
	archiveOff?: "Archived" | "No archive";
	/** Left out while several emails are ticked. */
	onReply?: () => void;
	/** What the drawer behind More offers. */
	more: EmailActionsProps;
	/** Where the drawer behind Move can send the email. */
	move: MoveDrawerProps;
	/** Why moving is off, as the button's own word: each account has its own folders. */
	moveOff?: "2 accounts";
	/** The email's account, named over its folders when there is more than one. */
	account?: string;
	drawer?: "more" | "move";
	onDrawerChange: (drawer?: "more" | "move") => void;
	/** One line on top of the bar, such as Undo. */
	notice?: ReactNode;
}

/**
 * The bottom bar of an open email. It acts on the email in view: after a swipe
 * to the next one, the host passes that one's actions. On a list where emails are
 * ticked it acts on all of them, and has no Reply.
 */
export function ReadingBar({
	about,
	onTrash,
	inTrash = false,
	onArchive,
	archiveOff,
	onReply,
	more,
	move,
	moveOff,
	account,
	drawer,
	onDrawerChange,
	notice,
}: ReadingBarProps) {
	return (
		<PhoneBar
			label="Email"
			notice={notice}
			tabs={[
				{ label: inTrash ? "Delete" : "Trash", icon: Trash, onClick: onTrash },
				{
					label: archiveOff ?? "Archive",
					icon: Archive,
					disabled: archiveOff !== undefined,
					onClick: archiveOff ? undefined : onArchive,
				},
				{
					label: moveOff ?? "Move",
					icon: FolderInput,
					disabled: moveOff !== undefined,
					onClick: moveOff ? undefined : () => onDrawerChange("move"),
				},
				{
					label: "More",
					icon: Ellipsis,
					opens: true,
					onClick: () => onDrawerChange("more"),
				},
			]}
			action={onReply && { label: "Reply", icon: Reply, onClick: onReply }}
			drawer={{
				title:
					drawer === "move"
						? ["Move to folder", account].filter(Boolean).join(" in ")
						: about,
				open: drawer !== undefined,
				onOpenChange: (open) => onDrawerChange(open ? "more" : undefined),
				children:
					drawer === "move" ? (
						<MoveDrawer {...move} />
					) : (
						<EmailActions {...more} />
					),
			}}
		/>
	);
}
