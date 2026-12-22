import { TriangleAlert } from "@remit/ui/icons";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";
import { NavIconBadge } from "../NavIconBadge";

export function WarningsNavIcon() {
	return (
		<NavIconBadge label={useWarningsAttention()}>
			<TriangleAlert className="size-4" />
		</NavIconBadge>
	);
}
