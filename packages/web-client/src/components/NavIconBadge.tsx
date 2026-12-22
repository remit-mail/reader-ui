import { Badge } from "@remit/ui";
import type { ReactNode } from "react";

/** A nav icon, with a dot while `label` says what wants attention. */
export function NavIconBadge({
	label,
	children,
}: {
	label: string | undefined;
	children: ReactNode;
}) {
	return (
		<span className="relative inline-flex">
			{children}
			{label && (
				<Badge
					variant="info"
					size="xs"
					radius="full"
					role="img"
					aria-label={label}
					className="absolute -top-1 -right-1 size-2 min-w-0 p-0"
				/>
			)}
		</span>
	);
}
