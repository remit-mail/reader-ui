import { SettingsLayout, SettingsMenuAction } from "@remit/ui";
import { Bug, LogOut } from "@remit/ui/icons";
import type { ReactNode } from "react";
import { useAuthProvider } from "../../auth/provider";
import { openBugReport } from "../../lib/bug-report";
import { useSettingsNavItems } from "../../routes/settings";
import { useGoToSection, useOpenSettingsSection } from "../../routing/sections";

export interface SettingsPageProps {
	activeId: string;
	title: string;
	description?: string;
	/** What the page's (i) button opens. */
	help?: ReactNode;
	children: ReactNode;
}

/** One settings page, with the categories and the way back around it. */
export function SettingsPage(props: SettingsPageProps) {
	const goToSection = useGoToSection();
	const items = useSettingsNavItems();
	const { Account } = useAuthProvider();
	const openSection = useOpenSettingsSection();
	return (
		<SettingsLayout
			{...props}
			items={items}
			onSelect={openSection}
			onBackToMail={() => goToSection("inbox")}
			menuFooter={
				<>
					<SettingsMenuAction
						icon={<Bug className="size-4" />}
						label="Report a bug"
						onClick={openBugReport}
					/>
					<Account>
						{({ signOut }) => (
							<SettingsMenuAction
								icon={<LogOut className="size-4" />}
								label="Sign out"
								onClick={signOut}
							/>
						)}
					</Account>
				</>
			}
		/>
	);
}
