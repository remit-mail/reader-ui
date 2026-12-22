import { type ReactNode, useRef } from "react";
import { SidePanel } from "./side-panel.js";
import { Button } from "./ui/button.js";

export interface ConfirmPromptProps {
	isOpen: boolean;
	title: string;
	description?: string;
	/** What the answer covers, when one line cannot hold it. */
	children?: ReactNode;
	confirmLabel: ReactNode;
	cancelLabel?: string;
	/** Red. Only for one-way actions. */
	destructive?: boolean;
	/** The confirm button waits, as while the action runs. */
	isBusy?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

/**
 * Asks before an action that no single button on the page starts, such as a
 * shortcut, a swipe or a menu item. Where one button starts it, use Fabric's
 * `ConfirmAction` in that button's place. The focus starts on Cancel, the answer
 * that changes nothing.
 */
export const ConfirmPrompt = ({
	isOpen,
	title,
	description,
	children,
	confirmLabel,
	cancelLabel = "Cancel",
	destructive = false,
	isBusy = false,
	onConfirm,
	onCancel,
}: ConfirmPromptProps) => {
	const cancelRef = useRef<HTMLButtonElement>(null);
	return (
		<SidePanel
			open={isOpen}
			onClose={onCancel}
			title={title}
			description={description}
			phone="sheet"
			initialFocus={cancelRef}
		>
			{children}
			<div className="flex flex-wrap gap-2">
				<Button
					ref={cancelRef}
					variant="secondary"
					className="h-11 desktop:h-8"
					onClick={onCancel}
				>
					{cancelLabel}
				</Button>
				<Button
					variant={destructive ? "destructive" : "default"}
					className="h-11 desktop:h-8"
					disabled={isBusy}
					onClick={onConfirm}
				>
					{confirmLabel}
				</Button>
			</div>
		</SidePanel>
	);
};
