import {
	APP_ICONS,
	AppShell,
	AppSidebar,
	type PrimaryAction,
	SidebarItem,
	TabBar,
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
	/** The open app's primary action, which the tab bar holds. */
	action?: PrimaryAction;
	hideTabBar?: boolean;
	children: ReactNode;
}

/**
 * What stays put around both apps: on desktop the sidebar and the top bar, and
 * where one pane fills the screen the tab bar over its bottom edge.
 */
export function AppFrame({
	places,
	topBar,
	action,
	hideTabBar = false,
	children,
}: AppFrameProps) {
	const isDesktop = useIsDesktop();
	const { items, active, switchTo } = useAppSwitch();

	return (
		<AppShell
			sidebar={
				isDesktop && (
					<AppSidebar
						items={items}
						active={active}
						onNavigate={switchTo}
						places={places}
						footer={<SidebarFooter />}
					/>
				)
			}
			topBar={isDesktop && topBar}
			tabBar={
				!isDesktop &&
				!hideTabBar && (
					<TabBar
						className="bottom-[max(1rem,env(safe-area-inset-bottom))] desktop:hidden"
						tabs={items.map(({ id, label }) => ({
							label,
							icon: APP_ICONS[id],
							current: id === active,
							onClick: () => switchTo(id),
						}))}
						action={action}
					/>
				)
			}
		>
			{children}
		</AppShell>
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
