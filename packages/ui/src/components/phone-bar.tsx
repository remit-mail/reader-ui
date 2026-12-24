import type { ReactNode } from "react";
import { cn } from "../lib/cn.js";
import { ABOVE_SHEET, NoticePlace } from "./notice-place.js";
import { Sheet } from "./shell/Sheet.js";
import { type PrimaryAction, type Tab, TabBar } from "./shell/TabBar.js";

/** What comes up from the bar: the folders on a list, the actions on an email. */
export interface PhoneBarDrawer {
	title: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Buttons in the drawer's title row, beside Close. */
	actions?: ReactNode;
	children: ReactNode;
}

export interface PhoneBarProps {
	/** What the bar holds, for screen readers. */
	label: string;
	/** The one with `opens` brings up the drawer on a tap. */
	tabs: Tab[];
	/** The filled button at the far right. It always means writing. */
	action?: PrimaryAction;
	/** Swiping up on the bar brings this up under the finger. */
	drawer: PhoneBarDrawer;
	/** One line that lies on top of the bar, such as the email it acts on. */
	notice?: ReactNode;
}

/**
 * The one bar at the bottom of every phone screen. It floats at least 16px above
 * the edge, because Android keeps the strip below it for the home gesture. It
 * fills its nearest positioned parent. A list behind it keeps `pb-28`, so its last
 * row clears the bar.
 */
export function PhoneBar({
	label,
	tabs,
	action,
	drawer,
	notice,
}: PhoneBarProps) {
	return (
		<Sheet
			title={drawer.title}
			open={drawer.open}
			onOpen={() => drawer.onOpenChange(true)}
			onClose={() => drawer.onOpenChange(false)}
			actions={
				<>
					<NoticePlace className={ABOVE_SHEET} />
					{drawer.actions}
				</>
			}
			pull={
				<div className="absolute inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-10 grid gap-2">
					{/* What scrolls behind the bar fades out, so no half line of text shows below it. */}
					<div
						aria-hidden="true"
						className={cn(
							"pointer-events-none absolute -inset-x-4 -bottom-4 bg-linear-to-t from-background to-transparent",
							notice ? "top-4 from-80%" : "top-1/2 from-40%",
						)}
					/>
					{/* Above the fade, and never wider than the bar. */}
					{notice && (
						<div
							data-bar-notice=""
							className="relative flex min-w-0 flex-col gap-2"
						>
							{notice}
						</div>
					)}
					<TabBar
						label={label}
						tabs={tabs}
						action={action}
						handle
						className="relative inset-auto"
					/>
				</div>
			}
		>
			{drawer.children}
		</Sheet>
	);
}
