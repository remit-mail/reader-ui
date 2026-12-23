import { X } from "../icons.js";
import { Button } from "./ui/button.js";

export interface PhoneSelectionHeaderProps {
	count: number;
	/** Every email that is loaded is ticked. */
	all: boolean;
	onToggleAll: () => void;
	onClose: () => void;
}

/**
 * The top line of a list while emails are being ticked. It takes the place of
 * the list's own line and is as tall, so no row moves. What to do with them is in
 * the bar at the bottom.
 */
export function PhoneSelectionHeader({
	count,
	all,
	onToggleAll,
	onClose,
}: PhoneSelectionHeaderProps) {
	return (
		<header className="flex h-12 shrink-0 items-center gap-1 px-1">
			<Button
				variant="ghost"
				size="icon"
				aria-label="Stop selecting"
				onClick={onClose}
				className="size-11 [&_svg]:size-5"
			>
				<X />
			</Button>
			<h1
				role="status"
				className="min-w-0 flex-1 truncate text-base font-label"
			>
				{count.toLocaleString()} selected
			</h1>
			<Button variant="ghost" onClick={onToggleAll} className="h-11 px-3">
				{all ? "Select none" : "Select all"}
			</Button>
		</header>
	);
}
