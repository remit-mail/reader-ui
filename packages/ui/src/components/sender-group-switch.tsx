import { cn } from "../lib/cn.js";

export interface SenderGroupOption<T extends string> {
	id: T;
	label: string;
	count: number | null;
}

export interface SenderGroupSwitchProps<T extends string> {
	options: SenderGroupOption<T>[];
	active: T;
	onSelect: (id: T) => void;
}

/**
 * VIP / Muted / Blocked selector for Senders & Rules. It wraps where
 * the row runs out of room.
 */
export function SenderGroupSwitch<T extends string>({
	options,
	active,
	onSelect,
}: SenderGroupSwitchProps<T>) {
	return (
		<div role="tablist" className="flex flex-wrap gap-1">
			{options.map((option) => {
				const selected = option.id === active;
				return (
					<button
						key={option.id}
						type="button"
						role="tab"
						aria-selected={selected}
						onClick={() => onSelect(option.id)}
						className={cn(
							"flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 desktop:min-h-8",
							selected
								? "bg-card shadow-xs"
								: "text-muted-foreground hover:bg-card/70 hover:text-foreground",
						)}
					>
						<span className="flex-1 truncate">{option.label}</span>
						<span className="text-xs text-faint tabular-nums">
							{option.count ?? "—"}
						</span>
					</button>
				);
			})}
		</div>
	);
}
