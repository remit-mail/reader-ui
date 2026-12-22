import { Dialog } from "@base-ui/react/dialog";
import { type ReactNode, useRef } from "react";

export interface WizardOverlayProps {
	label: string;
	children: ReactNode;
}

/**
 * Places a Wizard over the page that opened it, filling the window. It holds
 * the focus and answers no key itself: Exit and Back are on the Wizard.
 */
export function WizardOverlay({ label, children }: WizardOverlayProps) {
	const popup = useRef<HTMLDivElement>(null);
	return (
		<Dialog.Root open modal="trap-focus" disablePointerDismissal>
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
