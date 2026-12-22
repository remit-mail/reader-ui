import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import { type FolderTreeNode, type LabelOption, SidePanel } from "@remit/ui";
import { FilterEditor } from "./FilterEditor";

interface FilterEditorSurfaceProps {
	accountId: string;
	filter: RemitImapFilterResponse;
	folders: readonly FolderTreeNode[];
	delimiter?: string;
	labels: LabelOption[];
	onClose: () => void;
}

/**
 * The settings filter editor in the right-hand panel, a full page on a phone.
 * Opened from a filter row in Settings › Filters.
 */
export function FilterEditorSurface(props: FilterEditorSurfaceProps) {
	return (
		<SidePanel
			open
			onClose={props.onClose}
			title="Filter rule"
			description="These chips are the whole rule. What you see is what applies."
			fill
		>
			<FilterEditor {...props} />
		</SidePanel>
	);
}
