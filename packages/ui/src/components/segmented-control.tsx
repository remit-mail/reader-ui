import { cn } from "../lib/cn.js";

export interface SegmentedOption<T extends string> {
	value: T;
	label: string;
}

export interface SegmentedControlProps<T extends string> {
	name: string;
	options: SegmentedOption<T>[];
	value: T;
	onChange: (value: T) => void;
	size?: "sm" | "md";
	"aria-label"?: string;
}

const sizeClass = {
	sm: "min-h-9 px-3 text-xs",
	md: "min-h-11 px-4 text-dense",
};

export function SegmentedControl<T extends string>({
	name,
	options,
	value,
	onChange,
	size = "md",
	"aria-label": ariaLabel,
}: SegmentedControlProps<T>) {
	const activeIndex = options.findIndex((o) => o.value === value);
	return (
		<div
			role="radiogroup"
			aria-label={ariaLabel}
			className="inline-flex rounded-md border border-border bg-muted p-0.5"
		>
			{options.map((option, i) => {
				const selected = option.value === value;
				// Show a divider on the right edge when neither this segment nor its
				// right neighbour is active — keeps the line away from the thumb.
				const showDivider =
					!selected && i < options.length - 1 && activeIndex !== i + 1;
				return (
					<label
						key={option.value}
						className={cn(
							"relative flex cursor-pointer items-center justify-center rounded-[5px] font-medium transition-colors",
							sizeClass[size],
							selected
								? "bg-card text-foreground shadow"
								: "text-muted-foreground hover:text-foreground",
							showDivider &&
								"after:pointer-events-none after:absolute after:right-0 after:top-1/4 after:h-1/2 after:w-px after:bg-border",
						)}
					>
						<input
							type="radio"
							name={name}
							value={option.value}
							checked={selected}
							onChange={() => onChange(option.value)}
							className="sr-only"
						/>
						{option.label}
					</label>
				);
			})}
		</div>
	);
}
