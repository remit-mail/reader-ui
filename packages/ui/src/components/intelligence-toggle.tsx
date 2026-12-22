import { Info } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

export interface IntelligenceToggleProps {
	/** Whether the message details are open. */
	open?: boolean;
	/**
	 * Whether the toggle can act right now: a thread is open. When false the
	 * button still renders, greyed out (#52).
	 */
	enabled?: boolean;
	onToggle?: () => void;
	className?: string;
}

/**
 * The (i) button in the reading-pane toolbar that opens the message details.
 *
 * The toolbar's control set is fixed: the toggle occupies the same slot on
 * every view and in every selection state, and reports that it cannot act by
 * being disabled rather than by vanishing (#52). A control that appears and
 * disappears moves its neighbours and leaves the user with nothing to learn
 * from; a greyed-out one stays where they last saw it.
 */
export function IntelligenceToggle({
	open = false,
	enabled = true,
	onToggle,
	className,
}: IntelligenceToggleProps) {
	return (
		<Button
			variant="ghost"
			size="icon-sm"
			title="Intelligence"
			aria-label={
				open ? "Hide intelligence sidebar" : "Show intelligence sidebar"
			}
			aria-pressed={open}
			disabled={!enabled}
			onClick={onToggle}
			className={cn(open && "tint [--c:var(--fabric-accent)]", className)}
		>
			<Info />
		</Button>
	);
}
