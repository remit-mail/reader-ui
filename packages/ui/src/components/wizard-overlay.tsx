import { Dialog } from "@base-ui/react/dialog";
import { type ReactNode, useRef } from "react";

export interface WizardOverlayProps {
	label: string;
	/** What Escape does. Without it the key goes on to the page's own listeners. */
	onEscape?: () => void;
	children: ReactNode;
}

/**
 * Places a Wizard over the page that opened it, filling the window. It holds
 * the focus. A sheet open inside it takes Escape first.
 */
export function WizardOverlay({
	label,
	onEscape,
	children,
}: WizardOverlayProps) {
	const popup = useRef<HTMLDivElement>(null);
	return (
		<Dialog.Root
			open
			modal="trap-focus"
			disablePointerDismissal
			onOpenChange={(_open, details) => {
				if (onEscape) onEscape();
				else details.allowPropagation();
			}}
		>
			<Dialog.Portal>
				<Dialog.Popup
					ref={popup}
					aria-label={label}
					aria-modal="true"
					initialFocus={popup}
					className="safe-area-frame fixed inset-0 z-50 flex flex-col bg-background font-sans text-foreground outline-none"
				>
					{children}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
