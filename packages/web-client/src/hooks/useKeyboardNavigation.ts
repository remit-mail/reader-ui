import { overlayIsOpen, type TriageAction } from "@remit/ui";
import { useCallback, useEffect } from "react";

type KeyHandler = (event: KeyboardEvent) => void;

interface KeyBinding {
	key: string;
	handler: KeyHandler;
	/** If true, only trigger when no modifier keys are pressed */
	noModifiers?: boolean;
	/** If true, prevent default browser behavior */
	preventDefault?: boolean;
	/**
	 * Which triage action this key means. Naming it puts the binding under the
	 * overlay stack: an open overlay answers the action itself or contains it,
	 * and either way this binding stands down. Every key that also exists in the
	 * global key map owes one, or it acts through whatever is on top of it —
	 * `r` opening a reply behind the Move popover (#959) is that bug.
	 */
	action?: TriageAction;
}

interface UseKeyboardNavigationOptions {
	/** Whether the keyboard navigation is enabled */
	enabled?: boolean;
	/** Key bindings to register */
	bindings: KeyBinding[];
}

/**
 * Hook for handling keyboard navigation.
 * Registers global keyboard event listeners and calls handlers for matching keys.
 */
export const useKeyboardNavigation = ({
	enabled = true,
	bindings,
}: UseKeyboardNavigationOptions) => {
	const handleKeyDown = useCallback(
		(event: KeyboardEvent) => {
			if (event.defaultPrevented) return;

			// Skip if focus is in an input/textarea
			const target = event.target as HTMLElement;
			if (
				target.tagName === "INPUT" ||
				target.tagName === "TEXTAREA" ||
				target.isContentEditable
			) {
				return;
			}

			for (const binding of bindings) {
				const keyMatches =
					event.key.toLowerCase() === binding.key.toLowerCase();
				if (!keyMatches) continue;

				if (binding.action && overlayIsOpen()) continue;

				const hasModifiers =
					event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
				if ((binding.noModifiers ?? true) && hasModifiers) continue;

				if (binding.preventDefault) {
					event.preventDefault();
				}
				binding.handler(event);
				return;
			}
		},
		[bindings],
	);

	useEffect(() => {
		if (!enabled) return;

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [enabled, handleKeyDown]);
};
