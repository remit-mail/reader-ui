import type { FolderTreeNode, NavAccount, ThreadRowData } from "@remit/ui";

export const PERSONAL = "alice@example.com";
export const WORK = "alice.tan@acme.example";

export const MAILS: ThreadRowData[] = [
	{
		id: "booklets",
		accountId: PERSONAL,
		fromName: "Print shop",
		fromEmail: "orders@prints.example",
		subject: "Your booklets are ready",
		snippet: "Two hundred copies, folded and stapled. Open until six.",
		timeLabel: "14:40",
	},
	{
		id: "seeds",
		accountId: PERSONAL,
		fromName: "Garden club",
		fromEmail: "hello@garden.example",
		subject: "Seed swap on Saturday",
		snippet: "Bring what you have left. We start at ten in the greenhouse.",
		timeLabel: "13:05",
	},
	{
		id: "tickets",
		accountId: PERSONAL,
		fromName: "Harbour Cinema",
		fromEmail: "tickets@cinema.example",
		subject: "Your seats for Friday",
		snippet: "Row six, seats eleven and twelve. Doors open at half past seven.",
		timeLabel: "11:20",
		isRead: true,
	},
	{
		id: "parcel",
		accountId: PERSONAL,
		fromName: "Parcel Service",
		fromEmail: "track@parcel.example",
		subject: "Your order has shipped",
		snippet: "Estimated delivery: tomorrow before noon.",
		timeLabel: "09:48",
		isRead: true,
	},
	{
		id: "dinner",
		accountId: PERSONAL,
		fromName: "Grace Tollmere",
		fromEmail: "grace@example.org",
		subject: "Dinner on Saturday?",
		snippet: "We are thinking the new place on the corner, around seven.",
		timeLabel: "Yesterday",
		isRead: true,
	},
	{
		id: "library",
		accountId: PERSONAL,
		fromName: "City Library",
		fromEmail: "desk@library.example",
		subject: "Two books are due on Monday",
		snippet: "You can renew them once more from your account.",
		timeLabel: "Yesterday",
	},
	{
		id: "digest",
		accountId: PERSONAL,
		fromName: "The Weekly",
		fromEmail: "digest@weekly.example",
		subject: "Three long reads and a short one",
		snippet: "How lighthouses got their colours, and more.",
		timeLabel: "Tue",
		isRead: true,
	},
	{
		id: "bikes",
		accountId: PERSONAL,
		fromName: "Bike repair",
		fromEmail: "shop@bikes.example",
		subject: "New brakes fitted",
		snippet: "It is ready to collect. The old pads were quite worn.",
		timeLabel: "Mon",
		isRead: true,
	},
];

/** Written in remit, so nobody else has a copy. */
export const REMIT_DRAFTS: ThreadRowData[] = [
	{
		id: "draft-swap",
		fromName: "Garden club",
		fromEmail: "hello@garden.example",
		subject: "Re: Seed swap on Saturday",
		snippet: "I can bring beans and two kinds of",
		timeLabel: "14:52",
		isRead: true,
	},
	{
		id: "draft-dinner",
		fromName: "Grace Tollmere",
		fromEmail: "grace@example.org",
		subject: "Re: Dinner on Saturday?",
		snippet: "Seven works. Shall I book a table?",
		timeLabel: "Yesterday",
		isRead: true,
	},
	{
		id: "draft-empty",
		fromName: "Bike repair",
		fromEmail: "shop@bikes.example",
		subject: "Question about the bill",
		snippet: "Hello, I have a question about",
		timeLabel: "Mon",
		isRead: true,
	},
];

/** Written in another mail app, and kept on the mail server. */
export const SERVER_DRAFTS: ThreadRowData[] = [
	{
		id: "draft-library",
		fromName: "City Library",
		fromEmail: "desk@library.example",
		subject: "Renewing two books",
		snippet: "Could you renew both until the end of the month?",
		timeLabel: "Sun",
		isRead: true,
	},
];

/** An account without an Archive folder. */
export const FOLDERS: FolderTreeNode[] = [
	{ id: "inbox", label: "INBOX", path: "INBOX", messageCount: 318 },
	{ id: "allotment", label: "Allotment", path: "Allotment", messageCount: 42 },
	{ id: "done", label: "Done", path: "Done", messageCount: 2907 },
	{ id: "drafts", label: "Drafts", path: "Drafts", messageCount: 4 },
	{ id: "receipts", label: "Receipts", path: "Receipts", messageCount: 161 },
	{ id: "sent", label: "Sent", path: "Sent", messageCount: 1240 },
	{ id: "spam", label: "Spam", path: "Spam", messageCount: 12 },
	{ id: "trash", label: "Trash", path: "Trash", messageCount: 73 },
	{ id: "travel", label: "Travel", path: "Travel", messageCount: 88 },
];

export const NAV_ACCOUNTS: NavAccount[] = [PERSONAL, WORK].map((email) => ({
	id: email,
	label: email,
	email,
	hierarchyDelimiter: "/",
	mailboxes: [
		{ id: `${email}-inbox`, name: "Inbox", role: "inbox" },
		{ id: `${email}-archive`, name: "Archive", role: "archive" },
		{ id: `${email}-trash`, name: "Trash", role: "trash" },
	],
}));
