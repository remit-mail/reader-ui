import {
	type ComponentType,
	type CSSProperties,
	createContext,
	type ReactElement,
	type ReactNode,
	type SVGProps,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "#fabric-icons";
import { CalendarDays, Mail } from "../icons.js";
import { cn } from "../lib/cn.js";
import { isPlainClick } from "../lib/plain-click.js";
import { NoticePlace } from "./notice-place.js";
import {
	resizable,
	storeCollapsed,
	storedCollapsed,
	storedWidth,
} from "./shell/pane.js";
import { Button } from "./ui/button.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip.js";

export type AppId = "mail" | "calendar";

export interface AppSwitchItem {
	id: AppId;
	label: string;
	href: string;
}

export interface AppSwitcherProps {
	items: readonly AppSwitchItem[];
	active: AppId;
	/** Runs on a plain click; a modified click follows the link natively. */
	onNavigate: (id: AppId) => void;
}

const APP_ICONS: Record<AppId, ComponentType<SVGProps<SVGSVGElement>>> = {
	mail: Mail,
	calendar: CalendarDays,
};

const NAME = "sidebar";

/** On less the sidebar starts as a strip, so the open message keeps its room. */
const ROOM_FOR_SIDEBAR = "(min-width: 1100px)";

const startsCollapsed = (): boolean =>
	localStorage.getItem(`fabric-${NAME}`) === null
		? !window.matchMedia(ROOM_FOR_SIDEBAR).matches
		: storedCollapsed(NAME);

const CollapsedContext = createContext(false);

/** Whether the sidebar around this is folded to its strip of icons. */
export const useSidebarCollapsed = (): boolean => useContext(CollapsedContext);

/** What the floating bar takes: its own height and the strip below it. */
const ABOVE_TAB_BAR =
	"px-2 pb-[calc(max(1rem,env(safe-area-inset-bottom,0px))+4rem)]";

export interface AppShellProps {
	/** Desktop only: the `AppSidebar`. */
	sidebar?: ReactNode;
	/** Desktop only: search first, then the app's own actions. */
	topBar?: ReactNode;
	/** Where one pane fills the screen: the `PhoneBar` or `TabBar`, which floats. */
	tabBar?: ReactNode;
	children: ReactNode;
}

/**
 * What stays put around the page, on Fabric's wash: on desktop a sidebar as tall
 * as the window with the top bar beside it, elsewhere the tab bar over the foot
 * of the page. A list under it ends in `--app-tab-bar` of padding, so its last row
 * clears the bar. The page keeps its place in the tree, so a resize never
 * remounts it.
 */
export function AppShell({ sidebar, topBar, tabBar, children }: AppShellProps) {
	return (
		<div
			className="wash desktop:safe-area-frame relative flex h-full overflow-hidden font-sans text-foreground"
			style={
				tabBar ? ({ "--app-tab-bar": "7rem" } as CSSProperties) : undefined
			}
		>
			{sidebar}
			<div className="flex min-w-0 flex-1 flex-col">
				{/* It grows when the search field's chips wrap. */}
				{topBar && (
					<header className="flex min-h-14 shrink-0 items-center gap-2 px-4 py-1 md:px-6">
						{topBar}
					</header>
				)}
				{/* A notice ends above the bar, so the page under it needs no room for that. */}
				<div className="min-h-0 flex-1 has-[+[data-notice-place]:not(:empty)]:[--app-tab-bar:0px]">
					{children}
				</div>
				{tabBar && <NoticePlace className={ABOVE_TAB_BAR} />}
				{tabBar}
			</div>
		</div>
	);
}

export interface SidebarItemProps {
	icon: ReactNode;
	label: string;
	/** The link or button itself: an anchor, a router link. */
	render: ReactElement;
}

/** One entry of the sidebar. Folded, it is its icon with the label as a tooltip. */
export function SidebarItem({ icon, label, render }: SidebarItemProps) {
	const collapsed = useSidebarCollapsed();
	return (
		<Tooltip disabled={!collapsed}>
			<TooltipTrigger
				render={render}
				className={cn(
					"flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm text-muted-foreground outline-none hover:bg-card/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-xs [&_svg]:size-[18px] [&_svg]:shrink-0",
					collapsed && "justify-center px-0",
				)}
			>
				{icon}
				<span className={cn("truncate", collapsed && "sr-only")}>{label}</span>
			</TooltipTrigger>
			<TooltipContent side="right">{label}</TooltipContent>
		</Tooltip>
	);
}

export interface AppSidebarProps extends AppSwitcherProps {
	/** What the open app lists under its own entry: the folders, the calendars. */
	places: ReactNode;
	/** Pinned to the bottom: Settings. */
	footer: ReactNode;
}

/**
 * The app's sections in one column, with the open one's places under it. The
 * viewer folds it to a strip and drags its edge; both persist (see pane.ts).
 */
export function AppSidebar({
	items,
	active,
	onNavigate,
	places,
	footer,
}: AppSidebarProps) {
	const [collapsed, setCollapsed] = useState(startsCollapsed);
	const width = storedWidth(NAME) ?? 248;
	const sidebar = useRef<HTMLElement>(null);
	const handle = useRef<HTMLDivElement>(null);

	const collapse = (next: boolean) => {
		storeCollapsed(NAME, next);
		setCollapsed(next);
	};

	useEffect(() => {
		const pane = sidebar.current;
		if (collapsed || !handle.current || !pane) return;
		return resizable(handle.current, {
			name: NAME,
			edge: "end",
			min: 200,
			max: () => 400,
			width: () => pane.getBoundingClientRect().width,
			apply: (w) => pane.style.setProperty("--sidebar-w", `${w}px`),
		});
	}, [collapsed]);

	return (
		<CollapsedContext.Provider value={collapsed}>
			<aside
				ref={sidebar}
				aria-label="Sidebar"
				style={{ "--sidebar-w": `${width}px` } as CSSProperties}
				className={cn(
					"relative flex h-full shrink-0 flex-col gap-4 px-3 pt-2 pb-4",
					collapsed ? "w-[68px]" : "w-(--sidebar-w)",
				)}
			>
				{!collapsed && (
					// biome-ignore lint/a11y/useSemanticElements: a rule is not focusable, and this one is dragged
					<div
						ref={handle}
						role="separator"
						aria-orientation="vertical"
						aria-label="Resize the sidebar"
						aria-valuenow={width}
						tabIndex={0}
						className="pane-handle -right-1"
					/>
				)}
				<div
					className={cn(
						"flex h-10 shrink-0 items-center",
						collapsed && "justify-center",
					)}
				>
					{!collapsed && (
						<span className="px-3 text-[1.05rem] tracking-[.03em]">remit</span>
					)}
					<Button
						variant="ghost"
						size="icon-sm"
						className={cn(!collapsed && "ml-auto")}
						aria-label={
							collapsed ? "Expand the sidebar" : "Collapse the sidebar"
						}
						aria-expanded={!collapsed}
						onClick={() => collapse(!collapsed)}
					>
						{collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
					</Button>
				</div>
				<nav
					aria-label="Apps"
					className="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 overflow-y-auto"
				>
					{items.map((item) => {
						const Icon = APP_ICONS[item.id];
						const current = item.id === active;
						return (
							<div key={item.id} className="grid min-w-0 grid-cols-1 gap-1">
								<SidebarItem
									icon={<Icon aria-hidden="true" />}
									label={item.label}
									render={
										<a
											href={item.href}
											aria-current={current ? "page" : undefined}
											onClick={(click) => {
												if (!isPlainClick(click)) return;
												click.preventDefault();
												onNavigate(item.id);
											}}
										/>
									}
								/>
								{current && places}
							</div>
						);
					})}
				</nav>
				<div className="grid shrink-0 gap-1">{footer}</div>
			</aside>
		</CollapsedContext.Provider>
	);
}
