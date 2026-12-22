import { SettingsLayout } from "@remit/ui";
import type { ReactNode } from "react";
import { useSettingsNavItems } from "../../routes/settings";
import { useGoToSection, useOpenSettingsSection } from "../../routing/sections";

export interface SettingsPageProps {
	activeId: string;
	title: string;
	description?: string;
	/** What the page's (i) button opens. */
	help?: ReactNode;
	/** The page scrolls itself. */
	flush?: boolean;
	children: ReactNode;
}

/** One settings page, with the categories and the way back around it. */
export function SettingsPage(props: SettingsPageProps) {
	const goToSection = useGoToSection();
	const items = useSettingsNavItems();
	const openSection = useOpenSettingsSection();
	return (
		<SettingsLayout
			{...props}
			items={items}
			onSelect={openSection}
			onBackToMail={() => goToSection("inbox")}
		/>
	);
}
