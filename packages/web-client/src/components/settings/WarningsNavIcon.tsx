import { TriangleAlert } from "@remit/ui/icons";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";

export function WarningsNavIcon() {
	const attention = useWarningsAttention();
	return (
		<span className="relative inline-flex">
			<TriangleAlert className="size-4" />
			{attention && (
				<span
					role="img"
					aria-label={attention}
					className="absolute -top-1 -right-1 size-2 rounded-full bg-link"
				/>
			)}
		</span>
	);
}
