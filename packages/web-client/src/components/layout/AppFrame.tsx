import {
	type AppId,
	AppShell,
	AppSidebar,
	PhoneBar,
	type PhoneBarDrawer,
	type PhoneBarProps,
	type PrimaryAction,
	SidebarItem,
	type Tab,
	TabBar,
	useOverlayScope,
	useSidebarCollapsed,
} from "@remit/ui";
import { CalendarDays, Folder, Settings } from "@remit/ui/icons";
import type { ReactNode } from "react";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";
import { NavLink, useAppSwitch } from "../../routing";
import { InstallApp } from "../install/InstallApp";
import { useUndoLine } from "../mail/UndoNotice";
import { NavIconBadge } from "../NavIconBadge";
import type { PageAction } from "./page-action";

export interface AppFrameProps {
	/** What the open app lists under its entry in the desktop sidebar. */
	places: ReactNode;
	/** The desktop top bar's search and actions. */
	topBar: ReactNode;
	/** The open app's primary action, which the bar holds. */
	action?: PageAction;
	/** What the bar pulls up, from a swipe or a tap on the open app's tab. */
	drawer?: PhoneBarDrawer;
	/** Stands in the bar after the two apps. */
	search?: Tab;
	hideTabBar?: boolean;
	children: ReactNode;
}

const TAB_ICONS = { mail: Folder, calendar: CalendarDays };

/**
 * What stays put around both apps: on desktop the sidebar and the top bar, and
 * where one pane fills the screen the bar that floats over its foot.
 */
export function AppFrame({
	places,
	topBar,
	action,
	drawer,
	search,
	hideTabBar = false,
	children,
}: AppFrameProps) {
	const isDesktop = useIsDesktop();
	const { items, active, switchTo } = useAppSwitch();
	const goTo = (id: AppId) =>
		id === active && action?.onReselect ? action.onReselect() : switchTo(id);
	const hasTabBar = !isDesktop && !hideTabBar;
	useOverlayScope({
		id: "phone-drawer",
		open: hasTabBar && drawer?.open === true,
		answers: { back: () => drawer?.onOpenChange(false) },
	});

	return (
		<AppShell
			sidebar={
				isDesktop && (
					<AppSidebar
						items={items}
						active={active}
						onNavigate={goTo}
						places={places}
						footer={<SidebarFooter />}
					/>
				)
			}
			topBar={isDesktop && topBar}
			tabBar={
				hasTabBar && (
					<FrameBar
						action={action}
						drawer={drawer}
						tabs={[
							...items.map(
								({ id, label }): Tab => ({
									label,
									icon: TAB_ICONS[id],
									current: id === active && !search?.current,
									...(drawer && id === active
										? { opens: true }
										: { onClick: () => goTo(id) }),
								}),
							),
							...(search ? [search] : []),
						]}
					/>
				)
			}
		>
			{children}
		</AppShell>
	);
}

function FrameBar({
	tabs,
	action,
	drawer,
}: {
	tabs: Tab[];
	action: PrimaryAction | undefined;
	drawer: PhoneBarDrawer | undefined;
}) {
	if (!drawer) return <TabBar tabs={tabs} action={action} className="" />;
	return (
		<MainPhoneBar label="Main" tabs={tabs} action={action} drawer={drawer} />
	);
}

function MainPhoneBar(props: PhoneBarProps) {
	return <PhoneBar {...props} notice={useUndoLine()} />;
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
