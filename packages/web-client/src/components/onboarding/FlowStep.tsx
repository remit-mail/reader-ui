import { Wizard } from "@remit/ui";
import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";

/** Where a step sits: the wizard around it, its place in the list, and the ways out. */
export type Flow = Pick<
	ComponentProps<typeof Wizard>,
	"title" | "steps" | "activeStep" | "onStepChange" | "onExit"
>;

export interface FlowStepProps {
	flow: Flow;
	/** Heads the page and names the step in the list while it is open. */
	title: string;
	subtitle: string;
	/** The step's buttons and the hint beside them. */
	actions: ReactNode;
	children: ReactNode;
}

/** One screen of an account flow on Fabric's Wizard. */
export function FlowStep({
	flow,
	title,
	subtitle,
	actions,
	children,
}: FlowStepProps) {
	return (
		<Wizard
			{...flow}
			steps={flow.steps.map((step, index) =>
				index === flow.activeStep
					? { ...step, title, description: subtitle }
					: step,
			)}
			actions={actions}
		>
			<div className="max-w-xl">{children}</div>
		</Wizard>
	);
}

/** Enter on one of these presses it, so the step does not move on as well. */
const PRESSED_BY_ENTER = "button:not([aria-pressed]), a[href]";

/** Enter moves the step on and Escape goes back, wherever the focus is. */
export function useStepKeys({
	onEnter,
	onEscape,
}: {
	onEnter?: () => void;
	onEscape?: () => void;
}): void {
	// Read through a ref, so Enter sends what the fields hold now.
	const keys = useRef({ onEnter, onEscape });
	keys.current = { onEnter, onEscape };
	useEffect(() => {
		const handler = (event: KeyboardEvent) => {
			if (event.key === "Escape") keys.current.onEscape?.();
			if (event.key !== "Enter") return;
			const target = event.target;
			if (target instanceof Element && target.closest(PRESSED_BY_ENTER)) return;
			keys.current.onEnter?.();
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, []);
}
