import { useState } from "react";
import {
	Bug,
	CalendarDays,
	Download,
	Folder,
	LogOut,
	Search,
	Settings,
	SquarePen,
} from "../icons.js";
import { DrawerRow } from "./drawer-row.js";
import { ComfortableRow } from "./message-row.js";
import { PhoneBar } from "./phone-bar.js";
import { PhoneDrawer } from "./phone-drawer.js";
import { phoneAccounts, phoneLabels, phoneThreads } from "./phone-fixtures.js";
import { PhoneListHeader } from "./phone-list-header.js";
import { Button } from "./ui/button.js";

const nothing = () => undefined;

const listOf = (navId: string): { title: string; unread: number } => {
	if (navId === "inbox") return { title: "Unified inbox", unread: 13 };
	if (navId === "flagged") return { title: "Starred", unread: 1 };
	if (navId === "outbox") return { title: "Outbox", unread: 0 };
	const place =
		phoneLabels.find((label) => label.id === navId) ??
		phoneAccounts
			.flatMap((account) => account.mailboxes)
			.find((mailbox) => mailbox.id === navId);
	return { title: place?.name ?? "", unread: place?.unseen ?? 0 };
};

export interface PhoneDemoProps {
	/** Starts with the folder drawer open. */
	drawerOpen?: boolean;
	/** Starts in this list. */
	navId?: string;
}

/**
 * The phone view as one working screen, for the stories only. The app wires the
 * same parts to its routes and its mail.
 */
export function PhoneDemo({
	drawerOpen = false,
	navId: startNavId = "inbox",
}: PhoneDemoProps) {
	const [navId, setNavId] = useState(startNavId);
	const [foldersOpen, setFoldersOpen] = useState(drawerOpen);
	const { title, unread } = listOf(navId);

	return (
		<div className="relative flex h-dvh flex-col overflow-hidden bg-background">
			<PhoneListHeader
				title={title}
				unreadCount={unread}
				onOpenFilter={nothing}
			/>
			<ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-28">
				{phoneThreads.map((thread) => (
					<li key={thread.id}>
						<ComfortableRow thread={thread} />
					</li>
				))}
			</ul>
			<PhoneBar
				label="Mail"
				tabs={[
					{
						label: "Folders",
						icon: Folder,
						current: true,
						opens: true,
						onClick: () => setFoldersOpen(true),
					},
					{ label: "Calendar", icon: CalendarDays, onClick: nothing },
					{ label: "Search", icon: Search, onClick: nothing },
				]}
				action={{ label: "New message", icon: SquarePen, onClick: nothing }}
				drawer={{
					title: "Folders",
					open: foldersOpen,
					onOpenChange: setFoldersOpen,
					tall: true,
					actions: (
						<Button
							variant="ghost"
							size="icon"
							aria-label="Settings"
							className="size-11 [&_svg]:size-5"
						>
							<Settings />
						</Button>
					),
					children: (
						<PhoneDrawer
							accounts={phoneAccounts}
							labels={phoneLabels}
							selectedNavId={navId}
							inboxUnseen={13}
							onSelectNav={(id) => {
								setNavId(id);
								setFoldersOpen(false);
							}}
							footer={
								<>
									<DrawerRow icon={<Download />} label="Install remit" />
									<DrawerRow icon={<Bug />} label="Report a bug" />
									<DrawerRow icon={<LogOut />} label="Sign out" />
								</>
							}
						/>
					),
				}}
			/>
		</div>
	);
}
