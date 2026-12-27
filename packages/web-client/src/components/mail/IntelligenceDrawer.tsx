import { SidePanel } from "@remit/ui";
import {
	IntelligencePane,
	type IntelligencePaneProps,
} from "./IntelligencePane";

/**
 * Intelligence about the open message, over the page. It opens only when asked:
 * the toolbar's control, `i`, or the spam banner's "Why?".
 */
export function IntelligenceDrawer({
	isOpen,
	onClose,
	...pane
}: Omit<IntelligencePaneProps, "onClose"> & {
	isOpen: boolean;
	onClose: () => void;
}) {
	return (
		<SidePanel
			open={isOpen}
			onClose={onClose}
			title="Message details"
			description="Intelligence"
			fill
			answers={{ toggleIntelligence: onClose }}
		>
			<IntelligencePane {...pane} onClose={onClose} />
		</SidePanel>
	);
}
