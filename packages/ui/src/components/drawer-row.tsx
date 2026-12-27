import type { ReactNode } from "react";
import { cn } from "../lib/cn.js";
import type { NavLinkComponent } from "./app-shell-types.js";

/** A choice among several in a phone drawer: 36px to see and, with a gap of 8px, 44px to hit. */
export const drawerChipClass = (current: boolean) =>
	cn(
		"relative inline-flex h-9 max-w-full items-center gap-2 rounded-full px-3 text-sm outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring",
		current
			? "tint font-medium [--c:var(--fabric-accent)]"
			: "bg-secondary text-secondary-foreground active:bg-accent",
	);

export interface DrawerRowProps {
	icon: ReactNode;
	label: string;
	/** A quiet word behind the label, such as the account an inbox belongs to. */
	detail?: string;
	/** Unread emails, unless `countWord` says otherwise. Zero shows nothing. */
	count?: number;
	/** What a screen reader hears after the count. */
	countWord?: string;
	/** The place the reader is in. */
	current?: boolean;
	/** How many folders this one sits inside. */
	depth?: number;
	/** The row can't be used now. It stays visible, and says why when given a reason. */
	unavailable?: string | boolean;
	/** Renders the row as a link to this place. */
	navId?: string;
	linkComponent?: NavLinkComponent;
	onClick?: () => void;
}

/** One line of a phone drawer: a place to go, or an action on the open email. */
export function DrawerRow({
	icon,
	label,
	detail,
	count,
	countWord = "unread",
	current = false,
	depth = 0,
	unavailable,
	navId,
	linkComponent,
	onClick,
}: DrawerRowProps) {
	const className = cn(
		"flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-5 [&_svg]:shrink-0",
		current
			? "tint font-medium [--c:var(--fabric-accent)]"
			: "text-foreground active:bg-muted [&_svg]:text-muted-foreground",
		unavailable && "text-faint active:bg-transparent",
	);
	const unread = count !== undefined && count > 0;
	const body = (
		<>
			{depth > 0 && (
				<span
					className="shrink-0"
					style={{ width: `${depth * 1.25 - 0.75}rem` }}
					aria-hidden="true"
				/>
			)}
			{icon}
			<span className="flex min-w-0 flex-1 flex-col py-1">
				<span className="flex min-w-0 items-baseline gap-2">
					<span className={cn("truncate", unread && "font-medium")}>
						{label}
					</span>
					{detail && (
						<span className="min-w-0 flex-1 truncate text-sm font-normal text-muted-foreground">
							{detail}
						</span>
					)}
				</span>
				{typeof unavailable === "string" && (
					<span className="text-xs text-muted-foreground">{unavailable}</span>
				)}
			</span>
			{unread && (
				<span className="shrink-0 text-sm text-muted-foreground tabular-nums">
					{count.toLocaleString()}
				</span>
			)}
		</>
	);
	const name = [label, detail, unread ? `${count} ${countWord}` : undefined]
		.filter(Boolean)
		.join(", ");

	if (navId && linkComponent && !unavailable)
		return linkComponent({
			navId,
			className,
			ariaLabel: name,
			onClick,
			children: body,
		});
	return (
		<button
			type="button"
			aria-label={unavailable ? undefined : name}
			aria-current={current ? "page" : undefined}
			aria-disabled={unavailable ? true : undefined}
			onClick={unavailable ? undefined : onClick}
			className={className}
		>
			{body}
		</button>
	);
}
