import {
	DropdownMenuItem,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	isLabelColorValue,
	labelDotClass,
} from "@remit/ui";
import { Tag } from "@remit/ui/icons";
import { useApplyLabel } from "../../hooks/useApplyLabel";
import { useSidebar } from "../../hooks/useSidebar";

interface LabelApplyTriggerProps {
	mailboxId: string;
	messageIds: string[];
}

/**
 * "Apply label" for a selection — the manual "just these" scope (issue #26,
 * RFC 034 recap). A worded row at the foot of the selection bar's overflow
 * menu, opening the user's labels; picking one applies it to every selected
 * message. Renders nothing when there are no labels yet — an empty menu
 * offering only "create one in Settings" is dead weight; Settings › Labels is
 * where creation lives.
 */
export function LabelApplyTrigger({
	mailboxId,
	messageIds,
}: LabelApplyTriggerProps) {
	const { labels } = useSidebar();
	const { applyLabel } = useApplyLabel({ mailboxId });

	if (labels.length === 0) return null;

	return (
		<DropdownMenuSub>
			<DropdownMenuSubTrigger aria-label="Apply label to selected messages">
				<Tag />
				Apply label
			</DropdownMenuSubTrigger>
			<DropdownMenuSubContent className="max-w-72 min-w-44 [&_[role=menuitem]]:min-h-11 desktop:[&_[role=menuitem]]:min-h-8">
				{labels.map((label) => (
					<DropdownMenuItem
						key={label.labelId}
						onClick={() => applyLabel(messageIds, label.labelId, "Apply")}
					>
						<span
							className={`size-2.5 rounded-full ${
								isLabelColorValue(label.color)
									? labelDotClass[label.color]
									: labelDotClass.Default
							}`}
						/>
						{label.name}
					</DropdownMenuItem>
				))}
			</DropdownMenuSubContent>
		</DropdownMenuSub>
	);
}
