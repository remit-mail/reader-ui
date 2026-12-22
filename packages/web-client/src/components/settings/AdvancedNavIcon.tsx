/**
 * The Advanced nav icon, with the update dot.
 *
 * A dot on the way to settings is the entire notification budget an available
 * update gets outside the pane — no count, no copy, no action. Everywhere else
 * stays silent.
 */
import { Wrench } from "@remit/ui/icons";
import { useOptionalSelfUpdate } from "../../hooks/use-system-update";

export function AdvancedNavIcon() {
	const selfUpdate = useOptionalSelfUpdate();
	const updateAvailable =
		selfUpdate?.surface.status === "ready" &&
		selfUpdate.surface.section.status === "available";

	return (
		<span className="relative inline-flex">
			<Wrench className="size-4" />
			{updateAvailable && (
				<span
					role="img"
					aria-label="Update available"
					className="absolute -top-1 -right-1 size-2 rounded-full bg-link"
				/>
			)}
		</span>
	);
}
