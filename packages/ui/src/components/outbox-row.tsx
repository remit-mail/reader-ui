import { cn } from "../lib/cn.js";
import { LIST_ROW_ATTRIBUTE } from "../lib/roving-focus.js";
import { OutboxStatusBadge, type OutboxWord } from "./outbox-status-badge.js";

export interface OutboxRowProps {
	recipients: string;
	subject: string;
	/** Pre-formatted timestamp shown at the row's trailing edge. */
	time: string;
	word: OutboxWord;
	/** Why it wasn't sent. The other words say enough in a row. */
	reason?: string;
	selected?: boolean;
	onSelect: () => void;
}

/** Two coloured rows below each other need a stronger line than plain ones. */
const COLOUR: Partial<Record<OutboxWord, string>> = {
	notSent: "border-destructive/35 tint [--c:var(--fabric-bad)]",
	mayHaveBeenSent: "border-warning/50 bg-warning/10",
};

/** A mail in the Outbox. It has no buttons: a press opens the mail, which has them. */
export function OutboxRow({
	recipients,
	subject,
	time,
	word,
	reason,
	selected,
	onSelect,
}: OutboxRowProps) {
	return (
		<button
			type="button"
			{...LIST_ROW_ATTRIBUTE}
			onClick={onSelect}
			className={cn(
				"block w-full border-b border-border px-4 py-3 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
				COLOUR[word],
				selected && "tint [--c:var(--fabric-accent)]",
			)}
		>
			<span className="flex items-center justify-between gap-2">
				<span className="truncate text-dense font-medium">{recipients}</span>
				<span className="shrink-0 text-xs text-muted-foreground">{time}</span>
			</span>
			<span className="block truncate text-dense">{subject}</span>
			<span className="mt-1 flex items-center gap-2">
				<OutboxStatusBadge word={word} />
				{word === "notSent" && reason && (
					<span className="truncate text-xs text-muted-foreground">
						{reason}
					</span>
				)}
			</span>
		</button>
	);
}
