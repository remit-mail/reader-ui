import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "../lib/cn.js";

export type InputVariant = "default" | "inline";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
	icon?: ReactNode;
	/**
	 * `default` renders the boxed field (border, sunken surface, focus ring).
	 * `inline` is a borderless, transparent field for inline filter/search
	 * rows where the surrounding container owns the chrome.
	 */
	variant?: InputVariant;
	/**
	 * Optional trailing control rendered inside the field, after the input —
	 * it takes its own space in the row, so it never covers the typed value.
	 */
	trailing?: ReactNode;
	/** Forwarded to the underlying `<input>`. */
	ref?: Ref<HTMLInputElement>;
}

const wrapperVariants: Record<InputVariant, string> = {
	default: cn(
		"flex h-9 items-center gap-2 rounded-md border border-border bg-muted px-3 text-dense",
		"focus-within:border-input focus-within:ring-2 focus-within:ring-ring/30 transition-colors",
	),
	inline: "flex items-center gap-2 bg-transparent text-dense",
};

export function Input({
	icon,
	className,
	variant = "default",
	trailing,
	ref,
	...props
}: InputProps) {
	return (
		<div className={cn(wrapperVariants[variant], className)}>
			{icon && <span className="text-faint shrink-0">{icon}</span>}
			<input
				ref={ref}
				className="min-w-0 flex-1 bg-transparent text-foreground placeholder:text-faint outline-none"
				{...props}
			/>
			{trailing}
		</div>
	);
}
