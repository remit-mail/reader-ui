import {
	AppBar,
	AppShellSlotted,
	AppTabBar,
	Avatar,
	Badge,
	BriefEmpty,
	type BriefSyncProgress,
	Button,
	ComfortableRowBody,
	ComposeFab,
	cn,
	comfortableRowClass,
	FilterPanelProvider,
	FilterSheet,
	FilterToggle,
	inboxFilterConfig,
	MessageListPane,
	MobileReadingPane,
	type NavAccount,
	type NavLinkComponent,
	NavSidebar,
	ReadingPane,
	RefreshButton,
	SelectionTopBar,
	ShellTopBar,
	type ThreadData,
	type ThreadRowData,
	useAppShellLayout,
} from "@remit/ui";
import { Inbox, Menu, Search } from "@remit/ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { accounts, inboxMail, labels, quietAccounts } from "./fixtures";

const TITLE = "Unified inbox";
/** Short enough to show "Load more"; the server answers 50 a page. */
const PAGE = 12;

const noop = () => undefined;

/**
 * The account a row belongs to, in the shortest words that tell the accounts
 * apart: the name before the @, or the domain when two accounts share a name.
 * One account needs no tag.
 */
const accountTags = (feeding: NavAccount[]): Map<string, string> => {
	if (feeding.length < 2) return new Map();
	const names = feeding.map((account) => account.email.split("@")[0]);
	return new Map(
		feeding.map((account) => {
			const [name = "", domain = ""] = account.email.split("@");
			const shared = names.filter((other) => other === name).length > 1;
			return [account.id, shared ? domain : name];
		}),
	);
};

const unreadOf = (feeding: NavAccount[]): number =>
	feeding
		.flatMap((account) => account.mailboxes)
		.filter((mailbox) => mailbox.role === "inbox")
		.reduce((sum, mailbox) => sum + (mailbox.unseen ?? 0), 0);

const threadOf = (row: ThreadRowData): ThreadData => ({
	subject: row.subject,
	messages: [
		{
			id: row.id,
			fromName: row.fromName,
			fromEmail: row.fromEmail,
			toLabel: "me",
			dateLabel: row.timeLabel,
			snippet: row.snippet,
			bodyHtml: `<p>${row.snippet}</p>`,
			expanded: true,
		},
	],
});

const apps = [
	{ id: "mail" as const, label: "Mail", href: "#mail" },
	{ id: "calendar" as const, label: "Calendar", href: "#calendar" },
];

/**
 * The sidebar with its first entry as the build will name it. The kit still
 * names that entry the daily brief, so the story draws its content through the
 * link slot; every other entry is the kit's own.
 */
const Sidebar = ({
	navAccounts,
	selected,
	variant,
}: {
	navAccounts: NavAccount[];
	selected: string;
	variant?: "drawer";
}) => {
	const unread = unreadOf(navAccounts.filter((account) => !account.muted));
	const link: NavLinkComponent = ({
		navId,
		className,
		ariaLabel,
		title,
		children,
	}) => (
		<a
			href={`#${navId}`}
			className={className}
			title={title}
			aria-label={navId === "brief" ? TITLE : ariaLabel}
		>
			{navId === "brief" ? (
				<>
					<Inbox className="size-4 shrink-0" />
					<span className="flex-1 truncate">{TITLE}</span>
					{unread > 0 && (
						<span className="text-2xs tabular-nums">{unread}</span>
					)}
				</>
			) : (
				children
			)}
		</a>
	);
	return (
		<NavSidebar
			accounts={navAccounts}
			labels={labels}
			selectedNavId={selected}
			linkComponent={link}
			variant={variant}
		/>
	);
};

const ListHeader = ({
	unread,
	loaded,
	ticked,
	onTick,
}: {
	unread: number;
	loaded: string[];
	ticked: ReadonlySet<string>;
	onTick: (ids: string[]) => void;
}) => {
	const layout = useAppShellLayout();
	const narrow = layout !== null && !layout.showNavPane;
	return (
		<SelectionTopBar
			title={TITLE}
			count={ticked.size}
			onCancel={() => onTick([])}
			onDelete={noop}
			onMarkRead={noop}
			selectAll={
				loaded.length > 0
					? {
							checked: ticked.size === loaded.length,
							indeterminate: ticked.size > 0 && ticked.size < loaded.length,
							onChange: () =>
								onTick(ticked.size === loaded.length ? [] : loaded),
						}
					: undefined
			}
			navSlot={
				narrow && (
					<Button
						variant="ghost"
						size="touch"
						icon={<Menu className="size-5" />}
						onClick={layout.openNav}
						aria-label="Menu"
						className="-ml-2 shrink-0"
					/>
				)
			}
			titleMeta={
				<>
					<span className="shrink-0 text-2xs text-fg-subtle">
						{unread} unread
					</span>
					<FilterToggle />
					<RefreshButton
						state="idle"
						onRefresh={noop}
						label="Refresh unified inbox"
					/>
				</>
			}
			searchSlot={
				narrow && (
					<Button
						variant="ghost"
						size="touch"
						icon={<Search className="size-5" />}
						onClick={noop}
						aria-label="Search"
						className="shrink-0"
					/>
				)
			}
		/>
	);
};

const UnifiedList = ({
	mail,
	navAccounts,
	sync,
	openId,
	onOpen,
}: {
	mail: ThreadRowData[];
	navAccounts: NavAccount[];
	sync?: BriefSyncProgress;
	openId?: string;
	onOpen: (row: ThreadRowData) => void;
}) => {
	const layout = useAppShellLayout();
	const [category, setCategory] = useState("all");
	const [filters, setFilters] = useState<ReadonlySet<string>>(new Set());
	const [shown, setShown] = useState(PAGE);
	const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());

	const feeding = navAccounts.filter((account) => !account.muted);
	const tags = accountTags(feeding);
	const preset = inboxFilterConfig();

	// Stands in for the server, which answers each filter over the whole inbox.
	const matches = mail.filter(
		(row) =>
			(category === "all" || row.category === category) &&
			(!filters.has("unread") || !row.isRead) &&
			(!filters.has("flagged") || row.starred) &&
			(!filters.has("attachment") || row.hasAttachment),
	);
	const rows = matches.slice(0, shown);

	const clear = () => {
		setCategory("all");
		setFilters(new Set());
	};
	const narrowedBy = [
		...preset.filters.filter((filter) => filters.has(filter.id)),
		...preset.categories.filter(
			(option) => option.id === category && category !== "all",
		),
	].map((option) => option.label);

	return (
		<FilterPanelProvider hasSheet>
			<div className="flex h-full flex-col">
				<FilterSheet
					{...preset}
					selectedCategory={category}
					activeFilters={filters}
					onSelectCategory={setCategory}
					onToggleFilter={(id) =>
						setFilters((current) => {
							const next = new Set(current);
							if (!next.delete(id)) next.add(id);
							return next;
						})
					}
					onClear={clear}
				>
					<MessageListPane
						listTitle={TITLE}
						sections={[{ id: "inbox", threads: rows }]}
						flatList
						isDesktop={layout?.showReadingPane ?? true}
						listState={rows.length === 0 && !sync ? "empty" : "ready"}
						listScopeLabel={TITLE}
						listFilter={
							narrowedBy.length > 0
								? {
										label: `${narrowedBy.join(", ")} mail`,
										reach: "whole-folder",
										onClear: clear,
									}
								: undefined
						}
						selectionBar={
							<ListHeader
								unread={unreadOf(feeding)}
								loaded={rows.map((row) => row.id)}
								ticked={ticked}
								onTick={(ids) => setTicked(new Set(ids))}
							/>
						}
						listBody={
							sync ? (
								<BriefEmpty sync={sync} />
							) : (
								<div className="flex-1 overflow-y-auto">
									<div className="divide-y divide-line">
										{rows.map((row) => {
											const tag = tags.get(row.accountId ?? "");
											return (
												<button
													key={row.id}
													type="button"
													data-list-row=""
													onClick={() => onOpen(row)}
													className={cn(
														"group",
														comfortableRowClass({
															active: row.id === openId,
														}),
													)}
												>
													<ComfortableRowBody
														thread={row}
														selection={{
															checked: ticked.has(row.id),
															alwaysVisible: ticked.size > 0,
															onToggle: (event) => {
																event.preventDefault();
																event.stopPropagation();
																setTicked((current) => {
																	const next = new Set(current);
																	if (!next.delete(row.id)) next.add(row.id);
																	return next;
																});
															},
														}}
														badge={
															tag && (
																<Badge className="max-w-28 shrink-0">
																	<span className="truncate">{tag}</span>
																</Badge>
															)
														}
													/>
												</button>
											);
										})}
									</div>
									{rows.length < matches.length && (
										<button
											type="button"
											className="w-full py-3 text-sm text-fg-muted hover:text-fg"
											onClick={() => setShown(shown + PAGE)}
										>
											Load more
										</button>
									)}
								</div>
							)
						}
					/>
				</FilterSheet>
			</div>
		</FilterPanelProvider>
	);
};

interface ScreenProps {
	mail: ThreadRowData[];
	navAccounts: NavAccount[];
	sync?: BriefSyncProgress;
	narrow?: boolean;
	navOpen?: boolean;
	openSubject?: string;
}

const Screen = ({
	mail,
	navAccounts,
	sync,
	narrow = false,
	navOpen: startsOpen = false,
	openSubject,
}: ScreenProps) => {
	const [navOpen, setNavOpen] = useState(startsOpen);
	const [open, setOpen] = useState(
		mail.find((row) => row.subject === openSubject),
	);
	const list = (
		<UnifiedList
			mail={mail}
			navAccounts={navAccounts}
			sync={sync}
			openId={open?.id}
			onOpen={setOpen}
		/>
	);
	const thread = open && threadOf(open);

	return (
		<div
			className="flex h-dvh flex-col"
			style={narrow ? { ["--app-tab-bar" as string]: "3.5rem" } : undefined}
		>
			<div className="min-h-0 flex-1">
				<AppShellSlotted
					initialWidth={narrow ? 390 : 1440}
					nav={
						<Sidebar
							navAccounts={navAccounts}
							selected="brief"
							variant={narrow ? "drawer" : undefined}
						/>
					}
					navOpen={navOpen}
					onOpenNav={() => setNavOpen(true)}
					onCloseNav={() => setNavOpen(false)}
					topBar={
						narrow ? undefined : (
							<ShellTopBar
								search={{
									value: "",
									scope: "global",
									onChange: noop,
									onClear: noop,
									onClearQuery: noop,
								}}
								onCompose={noop}
								onReportBug={noop}
								onOpenSettings={noop}
								composeShortcut="c"
								refreshControl={
									<RefreshButton
										state="idle"
										onRefresh={noop}
										label="Refresh all accounts"
									/>
								}
								account={
									<Avatar name="Alice" email="alice@example.com" size="sm" />
								}
							/>
						)
					}
					appBar={
						narrow ? undefined : (
							<AppBar items={apps} active="mail" onNavigate={noop} />
						)
					}
					overlay={
						narrow && !open ? <ComposeFab onCompose={noop} /> : undefined
					}
					list={
						narrow && thread ? (
							<MobileReadingPane
								thread={thread}
								onBack={() => setOpen(undefined)}
							/>
						) : (
							list
						)
					}
					reading={narrow ? undefined : <ReadingPane thread={thread} />}
				/>
			</div>
			{narrow && <AppTabBar items={apps} active="mail" onNavigate={noop} />}
		</div>
	);
};

const phone = { viewport: { value: "mobile", isRotated: false } };
const desktop = { viewport: { value: "desktop", isRotated: false } };

const meta = {
	title: "Playground/Proposed/Unified inbox",
	tags: ["proposed"],
	component: Screen,
	parameters: { layout: "fullscreen" },
	globals: desktop,
	args: { mail: inboxMail, navAccounts: accounts },
} satisfies Meta<typeof Screen>;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * What remit opens on: one list, newest first, every row tagged with its
 * account. The muted account keeps its place in the sidebar and sends no mail
 * here. "Load more" fetches the next page, as in Starred.
 */
export const Default: Story = {
	args: { openSubject: "Your appointment moved to Friday 09:10" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByText("Daily brief")).toBeNull();
		await expect(
			canvas.queryByText("Minutes of the September meeting"),
		).toBeNull();
		await expect(
			canvas.getByRole("button", { name: "Load more" }),
		).toBeInTheDocument();
	},
};

export const Phone: Story = { args: { narrow: true }, globals: phone };

/** The sidebar without the daily brief: the unified inbox takes its place. */
export const PhoneSidebar: Story = {
	args: { narrow: true, navOpen: true },
	globals: phone,
};

/** A category narrows the list only while he has switched it on. */
export const FilterSwitchedOn: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByLabelText("Expand filters"));
		await userEvent.click(
			within(canvas.getByLabelText("Categories")).getByRole("button", {
				name: "Newsletter",
			}),
		);
		await expect(canvas.getByText("School closed on Monday")).toBeVisible();
		await expect(canvas.queryByText("Q3 planning")).toBeNull();
	},
};

export const PhoneFilterSwitchedOn: Story = {
	args: { narrow: true },
	globals: phone,
	play: FilterSwitchedOn.play,
};

/** No mail at all, in the words Starred and the labels already use. */
export const Empty: Story = {
	args: { mail: [], navAccounts: quietAccounts },
};

export const PhoneEmpty: Story = {
	args: { ...Empty.args, narrow: true },
	globals: phone,
};

/**
 * Remit opens here, so a new user lands here while the first sync runs. An
 * empty list would say there is no mail; this says it is still coming.
 */
export const PhoneFirstSync: Story = {
	args: { ...PhoneEmpty.args, sync: { synced: 1240, total: 8600 } },
	globals: phone,
};
