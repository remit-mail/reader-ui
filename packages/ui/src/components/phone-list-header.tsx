import { Funnel } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./ui/button.js";

export interface PhoneListHeaderProps {
	/** The open list's name. */
	title: string;
	/** `null` while the server has not answered; then no number shows. */
	unreadCount: number | null;
	/** What narrows the list, such as "Unread". It takes the place of the number. */
	filter?: string;
	/** Opens the filter drawer. Without it the list can't be filtered. */
	onOpenFilter?: () => void;
}

/**
 * The top line of a list on a phone: what it is, how much is unread, and the
 * filter. Everything else a thumb needs is in the bar at the bottom.
 */
export function PhoneListHeader({
	title,
	unreadCount,
	filter,
	onOpenFilter,
}: PhoneListHeaderProps) {
	return (
		<header className="flex h-12 shrink-0 items-center gap-2 pr-1 pl-4">
			<h1 className="min-w-0 truncate text-base font-label">{title}</h1>
			<span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
				{filter ??
					(unreadCount ? `${unreadCount.toLocaleString()} unread` : null)}
			</span>
			{onOpenFilter && (
				<Button
					variant="ghost"
					size="icon"
					aria-label={filter ? `Filter: ${filter}` : "Filter"}
					aria-haspopup="dialog"
					onClick={onOpenFilter}
					className={cn(
						"size-11 [&_svg]:size-5",
						filter && "tint [--c:var(--fabric-accent)]",
					)}
				>
					<Funnel />
				</Button>
			)}
		</header>
	);
}
