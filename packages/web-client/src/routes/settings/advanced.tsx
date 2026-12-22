/**
 * Advanced settings. Updates live here — and only here — with a full pane in
 * Settings › Advanced. Notification rules and export are future scope.
 */
import { createFileRoute } from "@tanstack/react-router";
import { InstallSettings } from "../../components/install/InstallApp";
import { ConfigTransferPanel } from "../../components/settings/ConfigTransferPanel";
import { OfflineStorageSettings } from "../../components/settings/OfflineStorageSettings";
import { SelfUpdatePanel } from "../../components/settings/SelfUpdatePanel";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { TlsRootCaDownload } from "../../components/settings/TlsRootCaDownload";
import { AppVersion } from "../../components/ui/AppVersion";
import { getRuntimeConfig } from "../../runtime-config";
import { advancedHelp } from "./-shared/help-copy";

export const Route = createFileRoute("/settings/advanced")({
	component: AdvancedSettings,
});

function AdvancedSettings() {
	return (
		<SettingsPage
			activeId="advanced"
			title="Advanced"
			description="Notification rules, export, and diagnostics."
			help={advancedHelp}
		>
			<InstallSettings />
			<OfflineStorageSettings />
			{getRuntimeConfig().updateMode === "self" && <SelfUpdatePanel />}
			<div className="mt-6 border-t border-border pt-4">
				<ConfigTransferPanel />
			</div>
			<div className="mt-6 border-t border-border pt-4">
				<p className="text-dense text-muted-foreground">
					Notification rules are coming in a future release.
				</p>
			</div>
			<TlsRootCaDownload />
			<div className="border-t border-border pt-4 mt-4">
				<p className="text-dense font-medium text-foreground mb-1">About</p>
				<AppVersion />
			</div>
		</SettingsPage>
	);
}
