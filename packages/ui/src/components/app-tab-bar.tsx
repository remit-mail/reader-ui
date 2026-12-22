import type { ComponentType, SVGProps } from "react";
import { CalendarDays, Mail } from "../icons.js";
import { cn } from "../lib/cn.js";
import { isPlainClick } from "../lib/plain-click.js";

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

export const APP_ICONS: Record<
	AppId,
	ComponentType<SVGProps<SVGSVGElement>>
> = { mail: Mail, calendar: CalendarDays };

/** The two apps under a phone's or an upright tablet's single pane. */
export function AppTabBar({ items, active, onNavigate }: AppSwitcherProps) {
	return (
		<nav
			aria-label="Apps"
			className="flex shrink-0 items-stretch justify-around border-t border-border bg-card px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]"
		>
			{items.map((item) => {
				const Icon = APP_ICONS[item.id];
				const current = item.id === active;
				return (
					<a
						key={item.id}
						href={item.href}
						aria-current={current ? "page" : undefined}
						onClick={(click) => {
							if (!isPlainClick(click)) return;
							click.preventDefault();
							onNavigate(item.id);
						}}
						className={cn(
							"flex min-h-12 min-w-16 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
							current
								? "tint [--c:var(--fabric-primary)]"
								: "text-muted-foreground hover:bg-muted hover:text-foreground",
						)}
					>
						<Icon className="size-5" aria-hidden="true" />
						<span className="text-[11px] font-medium">{item.label}</span>
					</a>
				);
			})}
		</nav>
	);
}
