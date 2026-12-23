import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { WarningsPanel } from "../../components/settings/WarningsPanel";
import { warningsHelp } from "./-shared/help-copy";

export const Route = createFileRoute("/settings/warnings")({
	component: WarningsSettings,
});

function WarningsSettings() {
	return (
		<SettingsPage
			activeId="warnings"
			title="Warnings"
			description="Messages that failed to sync, and messages set aside."
			help={warningsHelp}
		>
			<WarningsPanel />
		</SettingsPage>
	);
}
