import type { ReactNode } from "react";
import { NavMenuButton } from "./NavMenuButton";

/** The header of a list with nothing to tick: its name and what it holds. */
export function ListHeader({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) {
	return (
		<header className="flex h-10 shrink-0 items-center gap-2 px-4">
			<NavMenuButton />
			<h1 className="min-w-0 flex-1 truncate text-sm font-label">{title}</h1>
			{children}
		</header>
	);
}
