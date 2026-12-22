import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { SpamSettingsPanel } from "../../components/settings/spam/SpamSettingsPanel";

export const Route = createFileRoute("/settings/spam")({
	component: SpamSettings,
});

function SpamSettings() {
	return (
		<SettingsPage
			activeId="spam"
			title="Spam & phishing"
			description="What Remit flagged, and when it acts."
		>
			<SpamSettingsPanel />
		</SettingsPage>
	);
}
