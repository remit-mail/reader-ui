import type {
	NavAccount,
	NavLabel,
	NavMailbox,
	ThreadData,
	ThreadRowData,
} from "./app-shell-types.js";

const custom = (
	account: string,
	folders: [path: string, unseen?: number][],
): NavMailbox[] =>
	folders.map(([path, unseen]) => ({
		id: `${account}/${path}`,
		name: path.split("/").at(-1) ?? path,
		fullPath: path,
		unseen,
	}));

const system = (
	account: string,
	unseen: { inbox: number; junk: number },
): NavMailbox[] => [
	{
		id: `${account}/Inbox`,
		name: "Inbox",
		role: "inbox",
		unseen: unseen.inbox,
	},
	{ id: `${account}/Drafts`, name: "Drafts", role: "drafts", unseen: 2 },
	{ id: `${account}/Sent`, name: "Sent", role: "sent" },
	{ id: `${account}/Archive`, name: "Archive", role: "archive" },
	{ id: `${account}/Spam`, name: "Spam", role: "junk", unseen: unseen.junk },
	{ id: `${account}/Trash`, name: "Trash", role: "trash" },
];

/** Two accounts of 25 folders each. */
export const phoneAccounts: NavAccount[] = [
	{
		id: "personal",
		label: "Personal",
		email: "robin@personal.example",
		hierarchyDelimiter: "/",
		outboxPending: 0,
		mailboxes: [
			...system("personal", { inbox: 9, junk: 3 }),
			...custom("personal", [
				["Allotment", 1],
				["Bank"],
				["Bikes"],
				["Choir", 4],
				["Family"],
				["Family/Birthdays"],
				["Family/School", 2],
				["Garden club"],
				["House"],
				["House/Energy"],
				["House/Repairs", 1],
				["Insurance"],
				["Newsletters", 38],
				["Receipts"],
				["Subscriptions"],
				["Tax"],
				["Tax/2025"],
				["Tax/2026"],
				["Travel"],
			]),
		],
	},
	{
		id: "studio",
		label: "Studio",
		email: "robin@studio.example",
		hierarchyDelimiter: "/",
		outboxPending: 1,
		mailboxes: [
			...system("studio", { inbox: 4, junk: 1 }),
			...custom("studio", [
				["Accounts"],
				["Accounts/Invoices", 2],
				["Accounts/Quotes"],
				["Archive 2024"],
				["Clients", 1],
				["Clients/Harbour museum"],
				["Clients/Lantern festival", 3],
				["Clients/North library"],
				["Contracts"],
				["Events"],
				["Hosting"],
				["Ideas"],
				["Jobs"],
				["Legal"],
				["Press"],
				["Print shop"],
				["Suppliers"],
				["Team"],
				["Workshops", 5],
			]),
		],
	},
];

const label = (name: string, color: string, unseen?: number): NavLabel => ({
	id: `label:${name}`,
	name,
	color,
	unseen,
});

export const phoneLabels: NavLabel[] = [
	label("To do", "Red", 3),
	label("Waiting", "Orange", 1),
	label("Bills", "Yellow", 2),
	label("Orders", "Teal"),
	label("Tickets", "Blue"),
	label("Read later", "Purple", 12),
	label("School", "Green", 2),
	label("Health", "Red"),
	label("Volunteering", "Teal", 1),
	label("Recipes", "Orange"),
	label("Contracts", "Gray"),
	label("Photos", "Blue"),
	label("Neighbourhood", "Green", 4),
];

type Row = Pick<
	ThreadRowData,
	"fromName" | "subject" | "snippet" | "timeLabel"
> &
	Partial<ThreadRowData>;

const rows: Row[] = [
	{
		fromName: "Allotment committee",
		subject: "Water is off on Thursday morning",
		snippet: "The pump gets a new valve, so fill your cans on Wednesday.",
		timeLabel: "09:41",
		starred: true,
	},
	{
		fromName: "Mara Lindqvist",
		subject: "Choir: the new seating plan",
		snippet: "Altos move one row back. I drew it out in the attachment.",
		timeLabel: "09:12",
		hasAttachment: true,
		messageCount: 4,
	},
	{
		fromName: "Lantern festival",
		subject: "Programme booklet, second proof",
		snippet: "Page 6 now has the right map. Can you check the captions?",
		timeLabel: "08:55",
		messageCount: 3,
		labels: [{ labelId: "todo", name: "To do", color: "Red" }],
	},
	{
		fromName: "Brightwell Energy",
		subject: "Your yearly statement is ready",
		snippet:
			"You used 8% less than last year. The new amount starts in January.",
		timeLabel: "08:20",
		category: "transactional",
	},
	{
		fromName: "Tobias Fenn",
		subject: "Re: the bike trailer",
		snippet: "Saturday works. I can bring it over around eleven.",
		timeLabel: "07:48",
		isRead: true,
		messageCount: 6,
	},
	{
		fromName: "Northern Rail Desk",
		subject: "Your seats for 28 December",
		snippet: "Coach 4, seats 31 and 32. Your ticket is attached.",
		timeLabel: "Yesterday",
		hasAttachment: true,
		isRead: true,
	},
	{
		fromName: "The Weekly Loaf",
		subject: "Rye for people who are in a hurry",
		snippet: "Three loaves you can start after dinner, and one you can't.",
		timeLabel: "Yesterday",
		category: "newsletter",
	},
	{
		fromName: "Harbour museum",
		subject: "Opening night: who is coming?",
		snippet: "We need the final names by Friday for the door list.",
		timeLabel: "Yesterday",
		isRead: true,
	},
	{
		fromName: "Imke de Rooij",
		subject: "Parents' evening moved to the 14th",
		snippet: "The hall is taken on the 12th. Same time, same room.",
		timeLabel: "Yesterday",
	},
	{
		fromName: "Print shop",
		subject: "Quote for 400 booklets",
		snippet: "Matt cover, stapled, delivered in the second week of January.",
		timeLabel: "Mon",
		isRead: true,
		hasAttachment: true,
	},
	{
		fromName: "Garden club",
		subject: "Seed swap list",
		snippet: "Add what you bring. Beans are well covered already.",
		timeLabel: "Mon",
		isRead: true,
	},
	{
		fromName: "Sana Okafor",
		subject: "Photos from the harbour walk",
		snippet: "I kept the best twelve. The one with the dog is my favourite.",
		timeLabel: "Mon",
		starred: true,
		hasAttachment: true,
	},
	{
		fromName: "North library",
		subject: "Two books are due on Friday",
		snippet: "You can renew both once more from your account.",
		timeLabel: "Sun",
		category: "transactional",
		isRead: true,
	},
	{
		fromName: "Volunteer desk",
		subject: "Rota for January",
		snippet: "Three Saturdays are still open. Reply with the one you want.",
		timeLabel: "Sun",
	},
	{
		fromName: "Joost Aalders",
		subject: "Leak under the sink",
		snippet: "The plumber can come on Tuesday between ten and twelve.",
		timeLabel: "Sat",
		isRead: true,
		messageCount: 5,
	},
	{
		fromName: "Print shop",
		subject: "Your proof is waiting",
		snippet: "Approve it before noon and it goes to press the same day.",
		timeLabel: "Fri",
		isRead: true,
	},
	{
		fromName: "Tax office helpdesk",
		subject: "We received your papers",
		snippet: "You will hear from us within eight weeks.",
		timeLabel: "Thu",
		isRead: true,
	},
	{
		fromName: "Mara Lindqvist",
		subject: "Who has the spare key?",
		snippet: "The rehearsal room was locked again. Found it, never mind.",
		timeLabel: "Thu",
		isRead: true,
	},
];

/** The unified inbox. */
export const phoneThreads: ThreadRowData[] = rows.map((row, index) => ({
	id: `mail-${index + 1}`,
	accountId: index % 3 === 2 ? "studio" : "personal",
	fromEmail: `sender-${index + 1}@mail.example`,
	...row,
}));

const paragraphs = (...lines: string[]) =>
	lines.map((line) => `<p>${line}</p>`).join("");

const threads: Record<string, ThreadData> = {
	"mail-1": {
		subject: "Water is off on Thursday morning",
		messages: [
			{
				id: "mail-1-a",
				fromName: "Allotment committee",
				fromEmail: "committee@allotment.example",
				toLabel: "all plot holders",
				dateLabel: "Today, 09:41",
				snippet: "",
				expanded: true,
				bodyHtml: paragraphs(
					"Hello everyone,",
					"The pump gets a new valve on Thursday. The water is off from eight in the morning until about noon, so fill your cans on Wednesday evening.",
					"The tap by the shed is on its own pipe and keeps working. Please leave the hose there for others.",
					"See you at the seed swap,<br>The committee",
				),
			},
		],
	},
	"mail-3": {
		subject: "Programme booklet, second proof with the new map on page 6",
		messages: [
			{
				id: "mail-3-a",
				fromName: "Lantern festival",
				fromEmail: "office@lantern.example",
				toLabel: "me",
				dateLabel: "Mon, 16:20",
				snippet: "Here is the first proof. The map is still the old one.",
				bodyHtml: paragraphs(
					"Here is the first proof. The map is still the old one.",
				),
			},
			{
				id: "mail-3-b",
				fromName: "Print shop",
				fromEmail: "proofs@print.example",
				toLabel: "me, Lantern festival",
				dateLabel: "Yesterday, 11:05",
				snippet:
					"The new map is in. The blue comes out a little darker on matt.",
				expanded: true,
				bodyHtml: paragraphs(
					"The new map is in. The blue comes out a little darker on matt paper, so I made it one step lighter.",
					"If you want to see it printed, I can leave a copy at the counter this afternoon.",
				),
			},
			{
				id: "mail-3-c",
				fromName: "Lantern festival",
				fromEmail: "office@lantern.example",
				toLabel: "me, Print shop",
				dateLabel: "Today, 08:55",
				snippet: "Page 6 now has the right map. Can you check the captions?",
				expanded: true,
				bodyHtml: paragraphs(
					"Page 6 now has the right map. Can you check the captions? I am not sure about the name of the second bridge.",
					"We go to print on Friday at noon. After that only the website can still change.",
					"Thank you both!",
				),
			},
		],
	},
};

/** The open email behind a row. Most rows get a short one. */
export const phoneThread = (row: ThreadRowData): ThreadData =>
	threads[row.id] ?? {
		subject: row.subject,
		messages: [
			{
				id: `${row.id}-a`,
				fromName: row.fromName,
				fromEmail: row.fromEmail,
				toLabel: "me",
				dateLabel: row.timeLabel,
				snippet: row.snippet,
				expanded: true,
				bodyHtml: paragraphs("Hi,", row.snippet, "Talk soon!"),
			},
		],
	};
