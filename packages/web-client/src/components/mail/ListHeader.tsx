import type { ReactNode } from "react";

/** The header of a list with nothing to tick: its name and what it holds. */
export function ListHeader({
	title,
	searchField,
	children,
}: {
	title: string;
	/** Takes the title's place while search is open. */
	searchField?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<header className="flex min-h-12 shrink-0 items-center gap-2 px-4 md:min-h-10">
			{searchField || (
				<>
					<h1 className="min-w-0 flex-1 truncate text-sm font-label">
						{title}
					</h1>
					{children}
				</>
			)}
		</header>
	);
}
