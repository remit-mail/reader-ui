import type { NavAccount, NavLabel, ThreadRowData } from "@remit/ui";

export const accounts: NavAccount[] = [
	{
		id: "acc-personal",
		label: "alice@example.com",
		email: "alice@example.com",
		hierarchyDelimiter: "/",
		outboxPending: 0,
		mailboxes: [
			{ id: "personal-inbox", name: "Inbox", role: "inbox", unseen: 5 },
			{ id: "personal-drafts", name: "Drafts", role: "drafts" },
			{ id: "personal-sent", name: "Sent", role: "sent" },
			{ id: "personal-archive", name: "Archive", role: "archive" },
			{ id: "personal-spam", name: "Spam", role: "junk" },
			{ id: "personal-trash", name: "Trash", role: "trash" },
		],
	},
	{
		id: "acc-work",
		label: "alice.tan@acme.example",
		email: "alice.tan@acme.example",
		hierarchyDelimiter: "/",
		outboxPending: 0,
		mailboxes: [
			{ id: "work-inbox", name: "Inbox", role: "inbox", unseen: 4 },
			{ id: "work-drafts", name: "Drafts", role: "drafts" },
			{ id: "work-sent", name: "Sent", role: "sent" },
			{ id: "work-archive", name: "Archive", role: "archive" },
			{ id: "work-spam", name: "Spam", role: "junk" },
			{ id: "work-trash", name: "Trash", role: "trash" },
		],
	},
	{
		id: "acc-club",
		label: "club@example.org",
		email: "club@example.org",
		muted: true,
		hierarchyDelimiter: "/",
		outboxPending: 0,
		mailboxes: [
			{ id: "club-inbox", name: "Inbox", role: "inbox", unseen: 31 },
			{ id: "club-drafts", name: "Drafts", role: "drafts" },
			{ id: "club-sent", name: "Sent", role: "sent" },
			{ id: "club-spam", name: "Spam", role: "junk" },
			{ id: "club-trash", name: "Trash", role: "trash" },
		],
	},
];

export const labels: NavLabel[] = [
	{ id: "label:travel", name: "Travel", color: "Orange", unseen: 1 },
];

type Seed = [
	accountId: "acc-personal" | "acc-work" | "acc-club",
	fromName: string,
	fromEmail: string,
	subject: string,
	snippet: string,
	timeLabel: string,
	category: NonNullable<ThreadRowData["category"]>,
	extra?: Partial<ThreadRowData>,
];

const read = { isRead: true };

// Newest first, the way the server answers. The mail a reader must act on
// carries whatever category the classifier gave it and stays in date order.
const seeds: Seed[] = [
	[
		"acc-work",
		"Ada Lovelace",
		"ada@acme.example",
		"Q3 planning",
		"Can we move the review to Thursday? I have the numbers ready.",
		"12:40",
		"personal",
		{ starred: true },
	],
	[
		"acc-personal",
		"City Clinic",
		"no-reply@clinic.example",
		"Your appointment moved to Friday 09:10",
		"Please confirm the new time before tomorrow noon.",
		"12:12",
		"automated",
	],
	[
		"acc-personal",
		"Amara Okafor",
		"amara@example.org",
		"Signed lease attached",
		"Here is the countersigned copy for your records.",
		"11:03",
		"personal",
		{ hasAttachment: true },
	],
	[
		"acc-personal",
		"Outdoor Store",
		"news@outdoor.example",
		"Autumn sale starts now",
		"Up to 40% off jackets and boots this weekend only.",
		"10:47",
		"marketing",
		read,
	],
	[
		"acc-work",
		"Billing",
		"billing@saas.example",
		"Payment failed for invoice #1042",
		"Update your card before 1 October to keep the service running.",
		"09:55",
		"transactional",
	],
	[
		"acc-personal",
		"Grace Hopper",
		"grace@example.org",
		"Dinner on Saturday?",
		"We are thinking the new place on the corner, around seven.",
		"08:21",
		"personal",
		read,
	],
	[
		"acc-personal",
		"Hillside School",
		"office@school.example",
		"School closed on Monday",
		"The building has no heating. Please arrange care at home.",
		"07:58",
		"newsletter",
	],
	[
		"acc-work",
		"Chat",
		"notifications@chat.example",
		"Linus mentioned you in #design",
		"Linus: can you take a look at the new header?",
		"Yesterday",
		"social",
	],
	[
		"acc-personal",
		"Parcel Service",
		"track@parcel.example",
		"Your order has shipped",
		"Estimated delivery: tomorrow before noon.",
		"Yesterday",
		"transactional",
		read,
	],
	[
		"acc-work",
		"CI",
		"ci@builds.example",
		"Build passed on main",
		"All 212 checks passed in 6m 12s.",
		"Yesterday",
		"automated",
		read,
	],
	[
		"acc-personal",
		"The Weekly",
		"digest@weekly.example",
		"This week in type systems",
		"Variance, soundness and a long read on gradual typing.",
		"Tue",
		"newsletter",
		read,
	],
	[
		"acc-club",
		"Club board",
		"board@club.example",
		"Minutes of the September meeting",
		"The minutes and the new rota are attached.",
		"Tue",
		"personal",
	],
	[
		"acc-work",
		"Ken Thompson",
		"ken@acme.example",
		"Conference talk outline",
		"Here is the rough structure for the keynote.",
		"Tue",
		"personal",
	],
	[
		"acc-personal",
		"Energy Co",
		"service@energy.example",
		"Your meter reading is due",
		"Send your reading by Friday to avoid an estimate.",
		"Mon",
		"automated",
	],
	[
		"acc-work",
		"Mina Park",
		"mina@acme.example",
		"Contract draft, second round",
		"I marked the two clauses we still need to settle.",
		"Mon",
		"personal",
		{ hasAttachment: true, isRead: true },
	],
	[
		"acc-personal",
		"Book Club",
		"list@books.example",
		"October pick",
		"The votes are in. We meet on the 14th.",
		"Mon",
		"social",
		read,
	],
	[
		"acc-personal",
		"Rail Travel",
		"tickets@rail.example",
		"Your ticket for 3 October",
		"Coach 4, seat 61. Show this code at the gate.",
		"Sun",
		"transactional",
	],
	[
		"acc-work",
		"Olu Adeyemi",
		"olu@acme.example",
		"Notes from the design review",
		"Three open points, all small.",
		"Sun",
		"personal",
		read,
	],
];

const allMail: ThreadRowData[] = seeds.map(
	(
		[
			accountId,
			fromName,
			fromEmail,
			subject,
			snippet,
			timeLabel,
			category,
			extra,
		],
		index,
	) => ({
		id: `m${index}`,
		threadId: `t${index}`,
		accountId,
		fromName,
		fromEmail,
		subject,
		snippet,
		timeLabel,
		category,
		...extra,
	}),
);

const muted = new Set(
	accounts.filter((account) => account.muted).map((account) => account.id),
);

/** What the server answers: inbox mail of the accounts that are not muted. */
export const inboxMail: ThreadRowData[] = allMail.filter(
	(row) => row.accountId !== undefined && !muted.has(row.accountId),
);

/** The same accounts with nothing left to read. */
export const quietAccounts: NavAccount[] = accounts.map((account) => ({
	...account,
	mailboxes: account.mailboxes.map((mailbox) => ({
		...mailbox,
		unseen: undefined,
	})),
}));
