import type { ReactNode } from "react";
import { Archive, Ellipsis, FolderInput, Reply, Trash } from "../icons.js";
import { EmailActions, type EmailActionsProps } from "./email-actions.js";
import { MoveDrawer, type MoveDrawerProps } from "./move-drawer.js";
import { PhoneBar } from "./phone-bar.js";

export interface ReadingBarProps {
	/** Who wrote the email the drawer is about. The drawer says so in its title. */
	from: string;
	onTrash: () => void;
	/** The email is in Trash, where the button erases it after a question. */
	inTrash?: boolean;
	onArchive: () => void;
	/** Why archiving is off, as the button's own word: it stays, and explains itself. */
	archiveOff?: "Archived" | "No archive";
	onReply: () => void;
	/** What the drawer behind More offers. */
	more: EmailActionsProps;
	/** Where the drawer behind Move can send the email. */
	move: MoveDrawerProps;
	/** The email's account, named over its folders when there is more than one. */
	account?: string;
	drawer?: "more" | "move";
	onDrawerChange: (drawer?: "more" | "move") => void;
	/** One line on top of the bar, such as Undo. */
	notice?: ReactNode;
}

/**
 * The bottom bar of an open email. It acts on the email in view: after a swipe
 * to the next one, the host passes that one's actions.
 */
export function ReadingBar({
	from,
	onTrash,
	inTrash = false,
	onArchive,
	archiveOff,
	onReply,
	more,
	move,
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
					label: "Move",
					icon: FolderInput,
					onClick: () => onDrawerChange("move"),
				},
				{
					label: "More",
					icon: Ellipsis,
					opens: true,
					onClick: () => onDrawerChange("more"),
				},
			]}
			action={{ label: "Reply", icon: Reply, onClick: onReply }}
			drawer={{
				title:
					drawer === "move"
						? ["Move to folder", account].filter(Boolean).join(" in ")
						: `Email from ${from}`,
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
