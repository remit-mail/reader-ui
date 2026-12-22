import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { NavLink } from "../../routing/nav-link";
import { useSettingsSlots } from "../../settings-slots";

export const Route = createFileRoute("/settings/$slotId")({
	component: SlotSettings,
});

function SlotSettings() {
	const { slotId } = Route.useParams();
	const slot = useSettingsSlots().find(({ id }) => id === slotId);

	return (
		<SettingsPage
			activeId={slotId}
			title={slot ? slot.label : "Section not found"}
			help={slot?.help}
		>
			{slot ? (
				<slot.Component />
			) : (
				<div className="space-y-3 text-dense text-muted-foreground">
					<p>This settings section doesn't exist.</p>
					<NavLink to="/settings" variant="inline">
						Back to settings
					</NavLink>
				</div>
			)}
		</SettingsPage>
	);
}
