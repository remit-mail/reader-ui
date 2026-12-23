import type { ReactNode } from "react";
import { Archive, Ellipsis, FolderInput, Reply, Trash } from "../icons.js";
import { EmailActions, type EmailActionsProps } from "./email-actions.js";
import { PhoneBar } from "./phone-bar.js";

/** What the bar's drawer holds. */
export type ReadingDrawer = "more" | "move" | "label";

export interface ReadingBarProps {
	/** Who wrote the email the drawer is about. The drawer says so in its title. */
	from: string;
	/**
	 * Which email the bar acts on, for the line "Email from Print shop, 08:55". Only
	 * for a conversation where that isn't plain to see.
	 */
	actsOn?: { from: string; at: string };
	onTrash: () => void;
	/** The email is in Trash, where the button erases it after a question. */
	inTrash?: boolean;
	onArchive: () => void;
	/** Why archiving is off, as the button's own word: it stays, and explains itself. */
	archiveOff?: "Archived" | "No archive";
	onReply: () => void;
	/** What the drawer behind More offers. */
	more: EmailActionsProps;
	/** Where the email can go: a `MoveDrawer`. */
	move: ReactNode;
	/** The labels to pick from: a `LabelDrawer`. */
	labels?: ReactNode;
	/** The email's account, named over its folders when there is more than one. */
	account?: string;
	/** Stays on what the drawer held while it slides away. */
	drawer: ReadingDrawer;
	open: boolean;
	onOpen: (drawer: ReadingDrawer) => void;
	onClose: () => void;
	/** One line on top of the bar, such as Undo. */
	notice?: ReactNode;
}

/**
 * The bottom bar of an open email. It acts on the email in view: after a swipe
 * to the next one, the host passes that one's actions.
 */
export function ReadingBar({
	from,
	actsOn,
	onTrash,
	inTrash = false,
	onArchive,
	archiveOff,
	onReply,
	more,
	move,
	labels,
	account,
	drawer,
	open,
	onOpen,
	onClose,
	notice,
}: ReadingBarProps) {
	const drawers = {
		more: {
			title: `Email from ${from}`,
			children: <EmailActions {...more} />,
		},
		move: {
			title: ["Move to folder", account].filter(Boolean).join(" in "),
			children: move,
		},
		label: { title: "Apply label", children: labels },
	};
	return (
		<PhoneBar
			label="Email"
			notice={
				(notice || actsOn) && (
					<>
						{notice}
						{actsOn && (
							<p className="relative flex rounded-lg bg-card px-4 py-2 text-xs text-muted-foreground shadow-float">
								<span className="truncate">Email from {actsOn.from}</span>
								<span className="shrink-0">, {actsOn.at}</span>
							</p>
						)}
					</>
				)
			}
			tabs={[
				{ label: inTrash ? "Delete" : "Trash", icon: Trash, onClick: onTrash },
				{
					label: archiveOff ?? "Archive",
					icon: Archive,
					disabled: archiveOff !== undefined,
					onClick: onArchive,
				},
				{ label: "Move", icon: FolderInput, onClick: () => onOpen("move") },
				{ label: "More", icon: Ellipsis, opens: true },
			]}
			action={{ label: "Reply", icon: Reply, onClick: onReply }}
			drawer={{
				...drawers[drawer],
				open,
				onOpenChange: (next) => (next ? onOpen("more") : onClose()),
			}}
		/>
	);
}
