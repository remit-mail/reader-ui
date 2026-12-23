import { createFileRoute } from "@tanstack/react-router";
import { ConnectedAppsPanel } from "../../components/settings/ConnectedAppsPanel";
import { SettingsPage } from "../../components/settings/SettingsPage";

export const Route = createFileRoute("/settings/connected-apps")({
	component: ConnectedAppsSettings,
});

function ConnectedAppsSettings() {
	return (
		<SettingsPage
			activeId="connected-apps"
			title="Connected apps"
			description="Assistants and other apps that can use your mail."
		>
			<ConnectedAppsPanel />
		</SettingsPage>
	);
}
