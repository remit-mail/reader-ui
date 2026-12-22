import type { WizardStep } from "../components/shell/Wizard.js";

/**
 * The step list around the active step. A later step waits for this one, and
 * once the flow has `acted` the earlier ones are closed: going back would offer
 * to do again what is already done.
 */
export const stepsAround = (
	steps: readonly WizardStep[],
	activeStep: number,
	acted = false,
): WizardStep[] =>
	steps.map((step, index) => {
		if (index > activeStep) {
			return {
				...step,
				blockedReason: `Finish “${steps[activeStep].title}” first.`,
			};
		}
		if (index < activeStep && acted) {
			return { ...step, blockedReason: "Already done." };
		}
		return step;
	});
