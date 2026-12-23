import { SettingsLayout } from "@remit/ui";
import {
	CalendarDays,
	FolderTree,
	Funnel,
	Inbox,
	Palette,
	Puzzle,
	ShieldAlert,
	Sparkles,
	Tag,
	TriangleAlert,
	Users,
	Wrench,
} from "@remit/ui/icons";
import type { ReactNode } from "react";

const ITEMS = [
	{ id: "accounts", label: "Accounts", icon: Inbox },
	{ id: "senders", label: "Senders & Rules", icon: Users },
	{ id: "folders", label: "Folder roles", icon: FolderTree },
	{ id: "filters", label: "Filters", icon: Funnel },
	{ id: "labels", label: "Labels", icon: Tag },
	{ id: "classification", label: "Mail classification", icon: Sparkles },
	{ id: "spam", label: "Spam & phishing", icon: ShieldAlert },
	{ id: "calendars", label: "Calendars", icon: CalendarDays },
	{ id: "connected-apps", label: "Connected apps", icon: Puzzle },
	{ id: "appearance", label: "Appearance", icon: Palette },
	{ id: "warnings", label: "Warnings", icon: TriangleAlert },
	{ id: "advanced", label: "Advanced", icon: Wrench },
].map(({ icon: Icon, ...item }) => ({
	...item,
	icon: <Icon className="size-4" />,
}));

/** The app's settings around one page. */
export function SettingsShell({
	at,
	children,
}: {
	at: "accounts" | "calendars";
	children: ReactNode;
}) {
	return (
		<SettingsLayout
			items={ITEMS}
			activeId={at}
			title={at === "accounts" ? "Accounts" : "Calendars"}
			onSelect={() => undefined}
			onBackToMail={() => undefined}
		>
			{children}
		</SettingsLayout>
	);
}
