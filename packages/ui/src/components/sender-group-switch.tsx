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
 * VIP / Muted / Blocked selector for Senders & Rules. A vertical rail on
 * desktop; a horizontal tab strip below it so the dense table can own the
 * full width on phone and tablet.
 */
export function SenderGroupSwitch<T extends string>({
	options,
	active,
	onSelect,
}: SenderGroupSwitchProps<T>) {
	return (
		<div
			role="tablist"
			className={cn(
				"flex shrink-0 gap-1 overflow-x-auto border-b border-border p-2",
				"desktop:w-44 desktop:flex-col desktop:gap-0 desktop:overflow-visible desktop:border-r desktop:border-b-0 desktop:py-2 desktop:pr-2 desktop:pl-3",
			)}
		>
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
							"flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 text-left text-dense transition-colors desktop:min-h-0 desktop:px-2 desktop:py-1",
							selected
								? "tint [--c:var(--fabric-accent)] font-medium"
								: "text-muted-foreground hover:bg-muted hover:text-foreground",
						)}
					>
						<span className="flex-1 truncate">{option.label}</span>
						<span
							className={cn(
								"text-xs tabular-nums",
								selected ? "text-link" : "text-faint",
							)}
						>
							{option.count ?? "—"}
						</span>
					</button>
				);
			})}
		</div>
	);
}
