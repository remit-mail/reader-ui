import type { AnchorHTMLAttributes, ComponentProps } from "react";
import { cn } from "../lib/cn.js";
import { buttonVariants, Button as FabricButton } from "./ui/button.js";
import { Card as FabricCard } from "./ui/card.js";

// The buttons and card the hosts' own pages import, with the props those pages
// pass. Everything in this repo uses Fabric's `ui/button` and `ui/card`.

const variants = {
	primary: "default",
	secondary: "secondary",
	ghost: "ghost",
	danger: "destructive",
} as const;

const sizes = { sm: "sm", md: "default" } as const;

interface HostButtonLook {
	variant?: keyof typeof variants;
	size?: keyof typeof sizes;
}

export type ButtonProps = Omit<
	ComponentProps<typeof FabricButton>,
	"variant" | "size"
> &
	HostButtonLook;

export function Button({
	variant = "primary",
	size = "md",
	...props
}: ButtonProps) {
	return (
		<FabricButton variant={variants[variant]} size={sizes[size]} {...props} />
	);
}

export type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
	HostButtonLook;

export function ButtonLink({
	variant = "primary",
	size = "md",
	className,
	children,
	...props
}: ButtonLinkProps) {
	return (
		<a
			className={cn(
				buttonVariants({ variant: variants[variant], size: sizes[size] }),
				className,
			)}
			{...props}
		>
			{children}
		</a>
	);
}

export type CardProps = ComponentProps<"div"> & { raised?: boolean };

/** Without Fabric's own padding: the hosts' pages set theirs. */
export function Card({ raised: _raised, className, ...props }: CardProps) {
	return (
		<FabricCard className={cn("block gap-0 py-0", className)} {...props} />
	);
}
