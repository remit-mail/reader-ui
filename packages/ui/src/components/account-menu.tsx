import type { ReactNode } from "react";
import { LogOut } from "../icons.js";
import { useOverlayOpen } from "../lib/overlay-scope.js";
import { Avatar } from "./avatar.js";
import { Button } from "./ui/button.js";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu.js";

export interface AccountMenuSection {
	id: string;
	label: string;
	icon: ReactNode;
}

export interface AccountMenuProps {
	email: string | null;
	sections?: AccountMenuSection[];
	onOpenSection?: (id: string) => void;
	onSignOut: () => void;
}

export function AccountMenu({
	email,
	sections = [],
	onOpenSection,
	onSignOut,
}: AccountMenuProps) {
	const menu = useOverlayOpen("account-menu");

	return (
		<DropdownMenu {...menu}>
			<DropdownMenuTrigger
				render={
					<Button variant="ghost" aria-label="Account" className="size-11" />
				}
			>
				<Avatar
					name={email ?? "Account"}
					email={email ?? undefined}
					size="sm"
				/>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				className="w-auto max-w-72 min-w-44 [&_[role=menuitem]]:min-h-11 desktop:[&_[role=menuitem]]:min-h-8"
			>
				{email && (
					<DropdownMenuGroup>
						<DropdownMenuLabel
							className="truncate"
							title={email}
							data-testid="account-menu-email"
						>
							{email}
						</DropdownMenuLabel>
					</DropdownMenuGroup>
				)}
				{sections.map((section) => (
					<DropdownMenuItem
						key={section.id}
						onClick={() => onOpenSection?.(section.id)}
					>
						{section.icon}
						{section.label}
					</DropdownMenuItem>
				))}
				<DropdownMenuItem onClick={onSignOut}>
					<LogOut />
					Sign out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
