import {
	AppShell,
	AppSidebar,
	Badge,
	type BadgeProps,
	Button,
	ConfirmPrompt,
	cn,
	DESKTOP_MEDIA_QUERY,
	Empty,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	MessageBodyView,
	type NavAccount,
	NavSidebar,
	PhoneBar,
	PhoneDrawer,
	RowActions,
	SearchBar,
	SidebarItem,
	ThreeColumn,
	useMatchMedia,
} from "@remit/ui";
import {
	ArrowLeft,
	CalendarDays,
	CircleAlert,
	CircleCheckBig,
	Folder,
	MailOpen,
	Pencil,
	RotateCcw,
	Search,
	Settings,
	SquarePen,
	Trash,
	TriangleAlert,
} from "@remit/ui/icons";
import { useState } from "react";
import { type Mail, recipientsOf } from "./mails";

type WordId = "sent" | "notSent" | "mayHaveBeenSent" | "sentNotFiled";

interface Word {
	label: string;
	icon: typeof CircleAlert;
	badge: BadgeProps["variant"];
	row?: string;
	/** It counts in the number beside Outbox. */
	toCheck?: boolean;
	sendAgain?: boolean;
	edit?: boolean;
	/** The question before Delete. Without one there is no Delete. */
	deleteQuestion?: string;
}

/** The words a mail gets after Send, and what a person can do with each. */
const WORDS: Record<WordId, Word> = {
	sent: { label: "Sent", icon: CircleCheckBig, badge: "success-light" },
	notSent: {
		label: "Not sent",
		icon: CircleAlert,
		badge: "destructive-light",
		row: "tint [--c:var(--fabric-bad)]",
		toCheck: true,
		sendAgain: true,
		edit: true,
		deleteQuestion: "Delete this message?",
	},
	mayHaveBeenSent: {
		label: "May have been sent",
		icon: TriangleAlert,
		badge: "warning-light",
		row: "bg-warning/10",
		toCheck: true,
		edit: true,
		deleteQuestion: "Delete the only copy?",
	},
	sentNotFiled: {
		label: "Sent, not filed",
		icon: TriangleAlert,
		badge: "warning-light",
		row: "bg-warning/10",
		deleteQuestion: "Delete the only copy?",
	},
};

const wordOf = ({ status, sentAt }: Mail): Word => {
	if (status === "failed" || status === "blocked") return WORDS.notSent;
	if (status !== "unfiled") return WORDS.sent;
	return sentAt ? WORDS.sentNotFiled : WORDS.mayHaveBeenSent;
};

const noop = () => undefined;

const NAV_FOLDERS: NavAccount["mailboxes"] = [
	{ id: "inbox-folder", name: "Inbox", role: "inbox" },
	{ id: "drafts", name: "Drafts", role: "drafts" },
	{ id: "sent", name: "Sent", role: "sent" },
	{ id: "archive", name: "Archive", role: "archive" },
	{ id: "junk", name: "Junk", role: "junk" },
	{ id: "trash", name: "Trash", role: "trash" },
];

const navAccounts = (toCheck: number): NavAccount[] =>
	["alice@example.com", "alice.tan@acme.example"].map((email) => ({
		id: email,
		label: email,
		email,
		hierarchyDelimiter: "/",
		mailboxes: NAV_FOLDERS,
		outboxPending: toCheck,
	}));

function WordBadge({ mail }: { mail: Mail }) {
	const { icon: Icon, badge, label } = wordOf(mail);
	return (
		<Badge variant={badge}>
			<Icon aria-hidden="true" />
			{label}
		</Badge>
	);
}

interface MailActions {
	onSendAgain: (mail: Mail) => void;
	onDelete: (mail: Mail) => void;
}

/** A row has buttons on a desktop only. On a phone a tap opens the mail. */
function Row({
	mail,
	selected,
	hasButtons,
	onOpen,
	onSendAgain,
	onDelete,
}: MailActions & {
	mail: Mail;
	selected: boolean;
	hasButtons: boolean;
	onOpen: () => void;
}) {
	const { row, sendAgain, edit, deleteQuestion } = wordOf(mail);
	return (
		<div
			className={cn(
				"flex items-start gap-3 border-b border-border px-4 py-3 hover:bg-muted",
				selected ? "tint [--c:var(--fabric-accent)]" : row,
			)}
		>
			<button
				type="button"
				className="min-w-0 flex-1 text-left"
				onClick={onOpen}
			>
				<span className="flex items-center justify-between gap-2">
					<span className="truncate text-dense font-medium">
						{recipientsOf(mail)}
					</span>
					<span className="shrink-0 text-xs text-muted-foreground">
						{new Date(mail.updatedAt).toLocaleTimeString(undefined, {
							hour: "numeric",
							minute: "2-digit",
						})}
					</span>
				</span>
				<span className="block truncate text-dense">
					{mail.subject || "No subject"}
				</span>
				<span className="mt-1 flex items-center gap-2">
					<WordBadge mail={mail} />
					{mail.lastError && (
						<span className="truncate text-xs text-muted-foreground">
							— {mail.lastError}
						</span>
					)}
				</span>
			</button>
			{hasButtons && deleteQuestion && (
				<RowActions
					className="shrink-0 gap-0"
					actions={[
						...(sendAgain
							? [
									{
										label: "Send again",
										iconOnly: true,
										icon: <RotateCcw />,
										onClick: () => onSendAgain(mail),
									},
								]
							: []),
						...(edit
							? [
									{
										label: "Edit as draft",
										iconOnly: true,
										icon: <Pencil />,
										onClick: noop,
									},
								]
							: []),
					]}
					destructive={{
						label: "Delete",
						iconOnly: true,
						icon: <Trash />,
						onClick: () => onDelete(mail),
					}}
				/>
			)}
		</div>
	);
}

function OpenedMail({
	mail,
	onBack,
	onSendAgain,
	onDelete,
}: MailActions & { mail: Mail; onBack?: () => void }) {
	const { sendAgain, edit, deleteQuestion } = wordOf(mail);
	const button = "h-11 desktop:h-8";
	return (
		<div className="h-full overflow-y-auto pb-[var(--app-tab-bar,0px)]">
			<div className="border-b border-border p-4">
				{onBack && (
					<Button
						variant="ghost"
						className="-mt-2 -ml-2.5 h-11 text-muted-foreground"
						onClick={onBack}
					>
						<ArrowLeft />
						Back
					</Button>
				)}
				<h1 className="mb-3 text-xl font-semibold">
					{mail.subject || "No subject"}
				</h1>
				<dl className="grid grid-cols-[3rem_1fr] gap-x-2 gap-y-1 text-dense [&_dt]:text-muted-foreground">
					<dt>From:</dt>
					<dd>
						{mail.fromName} &lt;{mail.fromAddress}&gt;
					</dd>
					<dt>To:</dt>
					<dd>{mail.toAddresses?.join(", ")}</dd>
					<dt>Date:</dt>
					<dd>
						{new Date(mail.updatedAt).toLocaleString(undefined, {
							dateStyle: "medium",
							timeStyle: "short",
						})}
					</dd>
				</dl>
				<div className="mt-4 grid justify-items-start gap-2">
					<WordBadge mail={mail} />
					{mail.lastError && (
						<p className="max-w-prose text-dense">{mail.lastError}</p>
					)}
				</div>
				{deleteQuestion && (
					<div className="mt-3 flex flex-wrap gap-2">
						{sendAgain && (
							<Button className={button} onClick={() => onSendAgain(mail)}>
								<RotateCcw />
								Send again
							</Button>
						)}
						{edit && (
							<Button variant="secondary" className={button}>
								<Pencil />
								Edit as draft
							</Button>
						)}
						<Button
							variant="destructive"
							className={button}
							onClick={() => onDelete(mail)}
						>
							<Trash />
							Delete
						</Button>
					</div>
				)}
			</div>
			<div className="p-4">
				<MessageBodyView text={mail.textBody} />
			</div>
		</div>
	);
}

export interface OutboxDrawingProps {
	mails: Mail[];
	/** The opened mail. */
	openId?: string;
	/** The phone's folders are up, with the number beside Outbox. */
	foldersOpen?: boolean;
}

/** The Outbox after Send, on the shell the app has. Edit as draft does nothing here. */
export function OutboxDrawing({
	mails: initialMails,
	openId: initialOpenId,
	foldersOpen = false,
}: OutboxDrawingProps) {
	const isDesktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	const [mails, setMails] = useState(initialMails);
	const [openId, setOpenId] = useState(initialOpenId);
	const [deleting, setDeleting] = useState<Mail>();
	const [drawerOpen, setDrawerOpen] = useState(foldersOpen);
	const opened = mails.find(
		({ outboxMessageId }) => outboxMessageId === openId,
	);

	const nav = {
		accounts: navAccounts(mails.filter((mail) => wordOf(mail).toCheck).length),
		labels: [],
		inboxUnseen: 5,
		selectedNavId: "outbox",
	};
	const actions: MailActions = {
		onSendAgain: (again) =>
			setMails((current) =>
				current.map((mail) =>
					mail === again
						? { ...mail, status: "queued", lastError: undefined }
						: mail,
				),
			),
		onDelete: setDeleting,
	};

	const list = (
		<div className="flex h-full flex-col">
			<div className="flex h-10 shrink-0 items-center gap-2 px-4">
				<h1 className="flex-1 text-sm font-label">Outbox</h1>
				<span className="text-xs text-faint">
					{mails.length} {mails.length === 1 ? "message" : "messages"}
				</span>
			</div>
			<div className="flex-1 overflow-y-auto pb-[var(--app-tab-bar,0px)]">
				{mails.map((mail) => (
					<Row
						key={mail.outboxMessageId}
						mail={mail}
						selected={mail === opened}
						hasButtons={isDesktop}
						onOpen={() => setOpenId(mail.outboxMessageId)}
						{...actions}
					/>
				))}
			</div>
		</div>
	);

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
							places={<NavSidebar {...nav} />}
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
							opened ? (
								<OpenedMail mail={opened} {...actions} />
							) : (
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
							opened ? "bg-card" : "bg-background",
						)}
					>
						{opened ? (
							<OpenedMail
								mail={opened}
								onBack={() => setOpenId(undefined)}
								{...actions}
							/>
						) : (
							list
						)}
					</div>
				)}
			</AppShell>
			<ConfirmPrompt
				isOpen={deleting !== undefined}
				title={(deleting && wordOf(deleting).deleteQuestion) ?? ""}
				confirmLabel="Delete"
				destructive
				onCancel={() => setDeleting(undefined)}
				onConfirm={() => {
					setMails((current) => current.filter((mail) => mail !== deleting));
					setDeleting(undefined);
				}}
			/>
		</div>
	);
}
