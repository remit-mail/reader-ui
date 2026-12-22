import {
	AppShell,
	AppSidebar,
	AppTabBar,
	SidebarItem,
	useSidebarCollapsed,
} from "@remit/ui";
import { Settings } from "@remit/ui/icons";
import type { ReactNode } from "react";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";
import { NavLink, useAppSwitch } from "../../routing";
import { InstallApp } from "../install/InstallApp";
import { NavIconBadge } from "../NavIconBadge";

export interface AppFrameProps {
	/** What the open app lists under its entry in the desktop sidebar. */
	places: ReactNode;
	/** The desktop top bar's search and actions. */
	topBar: ReactNode;
	hideTabBar?: boolean;
	children: ReactNode;
}

/**
 * What stays put around both apps: on desktop the sidebar and the top bar, and
 * where one pane fills the screen the tab bar under it.
 */
export function AppFrame({
	places,
	topBar,
	hideTabBar = false,
	children,
}: AppFrameProps) {
	const isDesktop = useIsDesktop();
	const { items, active, switchTo } = useAppSwitch();

	if (isDesktop)
		return (
			<AppShell
				sidebar={
					<AppSidebar
						items={items}
						active={active}
						onNavigate={switchTo}
						places={places}
						footer={<SidebarFooter />}
					/>
				}
				topBar={topBar}
			>
				{children}
			</AppShell>
		);

	return (
		<div
			className="flex h-full w-full flex-col"
			style={hideTabBar ? undefined : { ["--app-tab-bar" as string]: "3.5rem" }}
		>
			<div className="min-h-0 flex-1">{children}</div>
			{!hideTabBar && (
				<AppTabBar items={items} active={active} onNavigate={switchTo} />
			)}
		</div>
	);
}

function SidebarFooter() {
	const collapsed = useSidebarCollapsed();
	const attention = useWarningsAttention();
	return (
		<>
			{!collapsed && <InstallApp />}
			<SidebarItem
				icon={
					<NavIconBadge label={attention}>
						<Settings aria-hidden="true" />
					</NavIconBadge>
				}
				label="Settings"
				render={
					<NavLink
						to="/settings/accounts"
						aria-label={attention ? `Settings — ${attention}` : "Settings"}
					/>
				}
			/>
		</>
	);
}
