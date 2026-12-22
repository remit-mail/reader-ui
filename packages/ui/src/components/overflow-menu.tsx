import type { ReactNode } from "react";
import { EllipsisVertical } from "../icons.js";
import { useOverlayOpen } from "../lib/overlay-scope.js";
import { Button } from "./ui/button.js";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu.js";

export interface OverflowMenuItem {
	key: string;
	label: string;
	icon?: ReactNode;
	onSelect: () => void;
}

export interface OverflowMenuProps {
	/** Names the trigger, which shows only an icon. */
	label: string;
	icon?: ReactNode;
	items?: OverflowMenuItem[];
	/** Rows below the items, such as a submenu. */
	children?: ReactNode;
}

/**
 * The secondary actions of a bar, behind one icon button. Renders nothing when
 * it has nothing to offer.
 */
export function OverflowMenu({
	label,
	icon = <EllipsisVertical className="size-5" />,
	items = [],
	children,
}: OverflowMenuProps) {
	const menu = useOverlayOpen("overflow-menu");
	if (items.length === 0 && !children) return null;

	return (
		<DropdownMenu {...menu}>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						aria-label={label}
						className="size-11 shrink-0 text-muted-foreground"
					/>
				}
			>
				{icon}
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				className="w-auto min-w-44 [&_[role=menuitem]]:min-h-11 desktop:[&_[role=menuitem]]:min-h-8"
			>
				{items.map((item) => (
					<DropdownMenuItem key={item.key} onClick={item.onSelect}>
						{item.icon}
						{item.label}
					</DropdownMenuItem>
				))}
				{children}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
