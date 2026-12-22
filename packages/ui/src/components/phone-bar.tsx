import type { ReactNode } from "react";
import { DrawerSheet } from "./shell/DrawerSheet.js";
import { type PrimaryAction, type Tab, TabBar } from "./shell/TabBar.js";

/** What comes up from the bar: the folders on a list, the actions on an email. */
export interface PhoneBarDrawer {
	title: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** A long list: it opens at 65% of the screen and scrolls on to full height. */
	tall?: boolean;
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
	/** One line that lies on top of the bar, such as Undo. */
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
		<DrawerSheet
			title={drawer.title}
			open={drawer.open}
			onOpen={() => drawer.onOpenChange(true)}
			onClose={() => drawer.onOpenChange(false)}
			tall={drawer.tall}
			actions={drawer.actions}
			pull={
				<div className="absolute inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-10 grid gap-2">
					{/* What scrolls behind the bar fades out, so no half line of text shows below it. */}
					<div
						aria-hidden="true"
						className="pointer-events-none absolute -inset-x-4 top-1/2 -bottom-4 bg-linear-to-t from-background from-40% to-transparent"
					/>
					{notice}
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
		</DrawerSheet>
	);
}
