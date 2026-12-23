import type { ReactNode } from "react";
import { Archive, Trash } from "../icons.js";
import { SwipeableRow } from "./ui/swipeable-row.js";

export interface MailRowSwipesProps {
	/**
	 * Left. Leave it out where deleting would erase the email or ask first: a
	 * swipe only does what Undo can bring back.
	 */
	onTrash?: () => void;
	/** Right. Leave it out where there is nothing to archive, or no Archive folder. */
	onArchive?: () => void;
	children: ReactNode;
}

/**
 * The two swipes on a row of mail. One movement does it: letting go past 96px
 * acts, letting go sooner slides the row back. A side that is left out doesn't
 * move. Both actions are also buttons on the open email.
 */
export function MailRowSwipes({
	onTrash,
	onArchive,
	children,
}: MailRowSwipesProps) {
	return (
		<SwipeableRow
			actOnRelease
			leading={
				onArchive && { label: "Archive", icon: Archive, onAct: onArchive }
			}
			trailing={onTrash && { label: "Trash", icon: Trash, onAct: onTrash }}
		>
			{children}
		</SwipeableRow>
	);
}
