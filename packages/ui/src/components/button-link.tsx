import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.js";
import { buttonVariants } from "./ui/button.js";

export type ButtonLinkProps = ComponentProps<"a"> &
	VariantProps<typeof buttonVariants>;

/** A link that looks like Fabric's button and is still announced as a link. */
export function ButtonLink({
	variant,
	size,
	className,
	children,
	...props
}: ButtonLinkProps) {
	return (
		<a className={cn(buttonVariants({ variant, size }), className)} {...props}>
			{children}
		</a>
	);
}
