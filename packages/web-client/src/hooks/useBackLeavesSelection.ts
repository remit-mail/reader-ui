import { useBlocker } from "@tanstack/react-router";
import { shouldExitSelectionOnNavigate } from "../lib/selection-mode";
import { isPanelInFront, useWizardStepValue } from "../routing";

/**
 * The back gesture (Android's back button, the browser's back) leaves selection
 * mode rather than the route. Only `BACK` is intercepted, so a navigation the app
 * itself starts, such as opening a message or switching mailboxes, is never
 * blocked, and the blocker is off entirely while nothing is being selected.
 */
export const useBackLeavesSelection = (
	isSelecting: boolean,
	exitSelection: () => void,
): void => {
	const wizardStep = useWizardStepValue();
	useBlocker({
		shouldBlockFn: ({ action }) => {
			if (isPanelInFront()) return false;
			if (!shouldExitSelectionOnNavigate(action, isSelecting, wizardStep))
				return false;
			exitSelection();
			return true;
		},
		enableBeforeUnload: false,
		disabled: !isSelecting || wizardStep !== undefined,
	});
};
