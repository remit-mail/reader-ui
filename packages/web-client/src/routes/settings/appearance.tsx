/**
 * Appearance settings — density and theme.
 * Instant-apply, no save button. Both settings persist in localStorage.
 *
 * Theme is driven by theme-preference.ts (setThemePreference /
 * getThemePreference) so the same preference that boots from theme.ts
 * is the one the picker shows and changes.
 */
import { type Density, Tabs, TabsList, TabsTrigger } from "@remit/ui";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { LIST_DENSITY_KEY, readDensity, writeDensity } from "../../lib/density";
import {
	getThemePreference,
	setThemePreference,
	type ThemePreference,
} from "../../lib/theme-preference";
import { appearanceHelp } from "./-shared/help-copy";

export const Route = createFileRoute("/settings/appearance")({
	component: AppearanceSettings,
});

function AppearanceSettings() {
	// The mail list on a phone has one density, so there is nothing to choose.
	const isDesktop = useIsDesktop();
	const [density, setDensity] = useState(() => readDensity(LIST_DENSITY_KEY));
	// Read the current stored preference so the picker reflects the boot-time value
	const [theme, setTheme] = useState<ThemePreference>(getThemePreference);

	const handleDensity = (value: Density) => {
		setDensity(value);
		writeDensity(LIST_DENSITY_KEY, value);
	};

	const handleTheme = (value: ThemePreference) => {
		setTheme(value);
		setThemePreference(value); // persists + applies immediately
	};

	return (
		<SettingsPage
			activeId="appearance"
			title="Appearance"
			description="How the app looks on this device. Changes apply at once."
			help={appearanceHelp}
		>
			<div className="space-y-5">
				{isDesktop && (
					<div className="space-y-2">
						<p className="text-dense font-medium text-foreground">Density</p>
						<Tabs value={density} onValueChange={handleDensity}>
							<TabsList aria-label="Density">
								<TabsTrigger value="comfortable">Comfortable</TabsTrigger>
								<TabsTrigger value="compact">Compact</TabsTrigger>
							</TabsList>
						</Tabs>
						<p className="text-xs text-faint">
							Sets the spacing of message rows in a folder. Unified inbox,
							Starred, labels, Drafts and Outbox keep their comfortable rows.
						</p>
					</div>
				)}

				{/* Theme */}
				<div className="space-y-2">
					<p className="text-dense font-medium text-foreground">Theme</p>
					<Tabs value={theme} onValueChange={handleTheme}>
						<TabsList
							aria-label="Theme"
							className="group-data-horizontal/tabs:h-13 desktop:group-data-horizontal/tabs:h-8"
						>
							<TabsTrigger value="system">System</TabsTrigger>
							<TabsTrigger value="light">Light</TabsTrigger>
							<TabsTrigger value="dark">Dark</TabsTrigger>
						</TabsList>
					</Tabs>
					<p className="text-xs text-faint">
						Applies immediately. System default follows your OS preference.
					</p>
				</div>
			</div>
		</SettingsPage>
	);
}
