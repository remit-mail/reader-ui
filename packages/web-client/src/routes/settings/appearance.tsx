/**
 * Appearance settings — density and theme.
 * Instant-apply, no save button. Both settings persist in localStorage.
 *
 * Theme is driven by theme-preference.ts (setThemePreference /
 * getThemePreference) so the same preference that boots from theme.ts
 * is the one the picker shows and changes.
 */
import { Tabs, TabsList, TabsTrigger } from "@remit/ui";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SettingsPage } from "../../components/settings/SettingsPage";
import {
	getThemePreference,
	setThemePreference,
	type ThemePreference,
} from "../../lib/theme-preference";
import { appearanceHelp } from "./-shared/help-copy";

export const Route = createFileRoute("/settings/appearance")({
	component: AppearanceSettings,
});

/* ------------------------------------------------------------------ */
/* Density helpers (local-only until user-preference storage exists)  */
/* ------------------------------------------------------------------ */

const DENSITY_KEY = "remit.density";
type Density = "comfortable" | "compact";

function readDensity(): Density {
	if (typeof localStorage === "undefined") return "comfortable";
	return (localStorage.getItem(DENSITY_KEY) as Density | null) ?? "comfortable";
}

/* ------------------------------------------------------------------ */
/* Page component                                                     */
/* ------------------------------------------------------------------ */

function AppearanceSettings() {
	const [density, setDensity] = useState<Density>(readDensity);
	// Read the current stored preference so the picker reflects the boot-time value
	const [theme, setTheme] = useState<ThemePreference>(getThemePreference);

	const handleDensity = (value: Density) => {
		setDensity(value);
		// Density is read by the mail list from the same localStorage key
		if (typeof localStorage !== "undefined") {
			localStorage.setItem(DENSITY_KEY, value);
		}
	};

	const handleTheme = (value: ThemePreference) => {
		setTheme(value);
		setThemePreference(value); // persists + applies immediately
	};

	return (
		<SettingsPage
			activeId="appearance"
			title="Appearance"
			description="Display density and colour theme — instant-apply."
			help={appearanceHelp}
		>
			<div className="space-y-5">
				{/* Density */}
				<div className="space-y-2">
					<p className="text-dense font-medium text-foreground">Density</p>
					<Tabs value={density} onValueChange={handleDensity}>
						<TabsList aria-label="Density">
							<TabsTrigger value="comfortable">Comfortable</TabsTrigger>
							<TabsTrigger value="compact">Compact</TabsTrigger>
						</TabsList>
					</Tabs>
					<p className="text-xs text-faint">
						Controls the spacing of message rows in the mail list.
					</p>
				</div>

				{/* Theme */}
				<div className="space-y-2">
					<p className="text-dense font-medium text-foreground">Theme</p>
					<Tabs value={theme} onValueChange={handleTheme}>
						<TabsList aria-label="Theme">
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
