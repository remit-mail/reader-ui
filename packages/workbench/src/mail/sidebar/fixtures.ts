import type { NavAccount } from "@remit/ui";

export const accounts: NavAccount[] = [
	{
		id: "acct-personal",
		label: "Personal",
		email: "reader@example.com",
		hierarchyDelimiter: "/",
		outboxPending: 2,
		mailboxes: [
			{ id: "personal-inbox", name: "Inbox", role: "inbox", unseen: 12 },
			{ id: "personal-sent", name: "Sent", role: "sent" },
			{ id: "personal-archive", name: "Archive", role: "archive" },
			{ id: "personal-trash", name: "Trash", role: "trash" },
			{ id: "personal-receipts", name: "Receipts", unseen: 3 },
			{ id: "personal-travel", name: "Travel" },
		],
	},
	{
		id: "acct-work",
		label: "Work",
		email: "reader@work.example",
		hierarchyDelimiter: "/",
		outboxPending: 0,
		mailboxes: [
			{ id: "work-inbox", name: "Inbox", role: "inbox", unseen: 4 },
			{ id: "work-sent", name: "Sent", role: "sent" },
			{ id: "work-trash", name: "Trash", role: "trash" },
		],
	},
];
