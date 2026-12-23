import {
	AppShell,
	AppSidebar,
	Button,
	cn,
	DESKTOP_MEDIA_QUERY,
	DrawerRow,
	Empty,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	type NavAccount,
	type NavLinkRenderProps,
	NavSidebar,
	PhoneBar,
	PhoneDrawer,
	SearchBar,
	SidebarItem,
	ThreeColumn,
	useMatchMedia,
	useSidebarCollapsed,
} from "@remit/ui";
import {
	CalendarDays,
	Clock,
	Folder,
	MailOpen,
	Search,
	Send,
	Settings,
	SquarePen,
} from "@remit/ui/icons";
import { type ComponentProps, type ReactNode, useState } from "react";

const noop = () => undefined;

const FOLDERS: NavAccount["mailboxes"] = [
	{ id: "inbox-folder", name: "Inbox", role: "inbox" },
	{ id: "drafts", name: "Drafts", role: "drafts" },
	{ id: "sent", name: "Sent", role: "sent" },
	{ id: "archive", name: "Archive", role: "archive" },
	{ id: "junk", name: "Spam", role: "junk" },
	{ id: "trash", name: "Trash", role: "trash" },
];

/** Without `outboxPending` an account lists no Outbox of its own. */
const ACCOUNTS: NavAccount[] = [
	"alice@example.com",
	"alice.tan@acme.example",
].map((email) => ({
	id: email,
	label: email,
	email,
	hierarchyDelimiter: "/",
	mailboxes: FOLDERS,
}));

interface OutboxPlaceProps {
	toCheck: number;
	current: boolean;
	onOpen: () => void;
}

const outboxName = (toCheck: number): string =>
	toCheck > 0 ? `Outbox, ${toCheck} to check` : "Outbox";

function SidebarOutbox({
	toCheck,
	current,
	onOpen,
	className,
}: OutboxPlaceProps & { className: string }) {
	const collapsed = useSidebarCollapsed();
	return (
		<button
			type="button"
			aria-label={outboxName(toCheck)}
			title={collapsed ? outboxName(toCheck) : undefined}
			aria-current={current ? "page" : undefined}
			className={cn(
				className,
				current && "bg-card font-medium text-foreground shadow-xs",
			)}
			onClick={onOpen}
		>
			<Send className="size-4 shrink-0" />
			{!collapsed && (
				<>
					<span className="flex-1 truncate">Outbox</span>
					{toCheck > 0 && (
						<span className="text-xs text-faint tabular-nums">{toCheck}</span>
					)}
				</>
			)}
		</button>
	);
}

function DrawerOutbox({ toCheck, current, onOpen }: OutboxPlaceProps) {
	return (
		<DrawerRow
			icon={<Clock />}
			label="Outbox"
			count={toCheck}
			current={current}
			navId="outbox"
			onClick={onOpen}
			linkComponent={({ className, children, onClick }) => (
				<button
					type="button"
					aria-label={outboxName(toCheck)}
					aria-current={current ? "page" : undefined}
					className={className}
					onClick={onClick}
				>
					{children}
				</button>
			)}
		/>
	);
}

/** An entry of the app's folder list, and what the drawing puts under it. */
function Entry({
	under,
	...button
}: ComponentProps<"button"> & { under: ReactNode }) {
	return (
		<>
			<button type="button" {...button} />
			{under}
		</>
	);
}

const withUnderStarred =
	(outbox: (className: string) => ReactNode) =>
	({ navId, ariaLabel, ...button }: NavLinkRenderProps) => (
		<Entry
			{...button}
			aria-label={ariaLabel}
			under={navId === "flagged" && outbox(button.className)}
		/>
	);

export interface ShellProps {
	place: "inbox" | "outbox";
	/** The number beside Outbox. */
	toCheck: number;
	onOpenOutbox: () => void;
	/** The phone's folders are up. */
	foldersOpen?: boolean;
	list: ReactNode;
	/** The opened mail. A phone shows it in place of the list. */
	item?: ReactNode;
}

/** The app's own shell, with the Outbox once, right under Starred. */
export function Shell({
	place,
	toCheck,
	onOpenOutbox,
	foldersOpen = false,
	list,
	item,
}: ShellProps) {
	const isDesktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	const [drawerOpen, setDrawerOpen] = useState(foldersOpen);
	const nav = {
		accounts: ACCOUNTS,
		labels: [],
		inboxUnseen: 2,
		selectedNavId: place,
	};
	const outbox = {
		toCheck,
		current: place === "outbox",
		onOpen: () => {
			setDrawerOpen(false);
			onOpenOutbox();
		},
	};

	return (
		<div className="h-dvh">
			<AppShell
				sidebar={
					isDesktop && (
						<AppSidebar
							items={[
								{ id: "mail", label: "Mail", href: "#mail" },
								{ id: "calendar", label: "Calendar", href: "#calendar" },
							]}
							active="mail"
							onNavigate={noop}
							places={
								<NavSidebar
									{...nav}
									linkComponent={withUnderStarred((className) => (
										<SidebarOutbox {...outbox} className={className} />
									))}
								/>
							}
							footer={
								<SidebarItem
									icon={<Settings aria-hidden="true" />}
									label="Settings"
									render={<button type="button" />}
								/>
							}
						/>
					)
				}
				topBar={
					isDesktop && (
						<>
							<SearchBar
								value=""
								onChange={noop}
								onClear={noop}
								placeholder="Search mail"
								className="max-w-md flex-1"
							/>
							<Button className="ml-auto">
								<SquarePen />
								Compose
							</Button>
						</>
					)
				}
				tabBar={
					!isDesktop && (
						<PhoneBar
							label="Main"
							tabs={[
								{ label: "Mail", icon: Folder, current: true, opens: true },
								{ label: "Calendar", icon: CalendarDays, onClick: noop },
								{ label: "Search", icon: Search, onClick: noop },
							]}
							action={{ label: "New message", icon: SquarePen, onClick: noop }}
							drawer={{
								title: "Folders",
								open: drawerOpen,
								onOpenChange: setDrawerOpen,
								children: (
									<PhoneDrawer
										{...nav}
										onSelectNav={() => setDrawerOpen(false)}
										linkComponent={withUnderStarred(() => (
											<DrawerOutbox {...outbox} />
										))}
									/>
								),
							}}
						/>
					)
				}
			>
				{isDesktop ? (
					<ThreeColumn
						listTitle="Messages"
						name="after-send-list"
						defaultListWidth={384}
						minListWidth={280}
						list={list}
						item={
							item ?? (
								<Empty className="h-full">
									<EmptyHeader>
										<EmptyMedia variant="icon">
											<MailOpen />
										</EmptyMedia>
										<EmptyTitle>Select a message to read</EmptyTitle>
									</EmptyHeader>
								</Empty>
							)
						}
						empty={null}
					/>
				) : (
					<div
						className={cn(
							"safe-area-frame h-full overflow-hidden pb-0",
							item ? "bg-card" : "bg-background",
						)}
					>
						{item ?? list}
					</div>
				)}
			</AppShell>
		</div>
	);
}
