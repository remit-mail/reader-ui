import type { ReactNode } from "react";
import { Archive, Ellipsis, FolderInput, Reply, Trash } from "../icons.js";
import { EmailActions, type EmailActionsProps } from "./email-actions.js";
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
	onMove: () => void;
	onReply: () => void;
	/** What the drawer behind More offers. */
	more: EmailActionsProps;
	moreOpen: boolean;
	onMoreOpenChange: (open: boolean) => void;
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
	onMove,
	onReply,
	more,
	moreOpen,
	onMoreOpenChange,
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
				{ label: "Move", icon: FolderInput, onClick: onMove },
				{
					label: "More",
					icon: Ellipsis,
					opens: true,
					onClick: () => onMoreOpenChange(true),
				},
			]}
			action={{ label: "Reply", icon: Reply, onClick: onReply }}
			drawer={{
				title: `Email from ${from}`,
				open: moreOpen,
				onOpenChange: onMoreOpenChange,
				children: <EmailActions {...more} />,
			}}
		/>
	);
}
