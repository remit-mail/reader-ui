import type { PageBannerEntry } from "@remit/ui";
import {
	MINUTE,
	outboxMessage,
	PERSONAL,
} from "@/mocks/story-frame/mail-world";

export type Mail = ReturnType<typeof outboxMessage>;

const mail = (
	seed: Omit<Parameters<typeof outboxMessage>[0], "accountId">,
): Mail => outboxMessage({ ...seed, accountId: PERSONAL });

export type WordId = "sent" | "notSent" | "mayHaveBeenSent" | "sentNotFiled";

/** Which of the four words a mail gets. A notice goes by the same word. */
export const wordIdOf = ({ status, sentAt }: Mail): WordId => {
	if (status === "failed" || status === "blocked") return "notSent";
	if (status !== "unfiled") return "sent";
	return sentAt ? "sentNotFiled" : "mayHaveBeenSent";
};

// The reasons as the server is going to write them (task 12 of the issue).
const UNREACHABLE =
	"Remit couldn't connect to the mail server. Send this message again later.";
const STOPPED =
	"Sending stopped before the result was stored, so this message may already have been delivered. Check with the recipient before sending it again.";
const NOT_FILED =
	"This message was sent, but remit found no Sent folder in this account for the copy. Choose one in Settings for your next messages.";

export const sent = mail({
	id: "planning",
	to: "ada@example.com",
	subject: "Re: Q3 planning",
	body: "Thursday works for me. I'll bring the numbers.",
	status: "queued",
	ago: 40 * MINUTE,
});

export const notSent = mail({
	id: "review",
	to: "jonas@example.org",
	subject: "Design review notes",
	body: "Hi Jonas,\n\nHere are the notes from this morning. The header stays as it is, and we look at the search again next week.\n\nAlice",
	status: "failed",
	ago: 58 * MINUTE,
	lastError: UNREACHABLE,
});

export const mayHaveBeenSent = {
	...mail({
		id: "lease",
		to: "amara@example.org",
		subject: "Signed lease",
		body: "Hi Amara,\n\nThe lease is signed. The first of the month works for us.\n\nAlice",
		status: "unfiled",
		ago: 70 * MINUTE,
		lastError: STOPPED,
	}),
	ccAddresses: ["mira@example.org"],
};

export const sentNotFiled = mail({
	id: "minutes",
	to: "ken@example.org",
	subject: "Minutes",
	body: "Hi Ken,\n\nThe minutes of Tuesday, as promised.\n\nAlice",
	status: "unfiled",
	ago: 89 * MINUTE,
	sentAgo: 89 * MINUTE,
	lastError: NOT_FILED,
});

export const oneOfEach = [sent, notSent, mayHaveBeenSent, sentNotFiled];

const MORE = [
	{ to: "ada@example.com", subject: "Budget for the autumn" },
	{ to: "ken@example.org", subject: "Room for Thursday" },
];

export const threeNotSent = [
	notSent,
	...MORE.map((more, index) => ({
		...notSent,
		outboxMessageId: `out-not-sent-${index}`,
		toAddresses: [more.to],
		subject: more.subject,
	})),
];

export const twoMayHaveBeenSent = [
	mayHaveBeenSent,
	{
		...mayHaveBeenSent,
		outboxMessageId: "out-may-have-been-sent",
		toAddresses: ["ken@example.org"],
		ccAddresses: [],
		subject: "Room for Thursday",
	},
];

const GUESTS = ["jonas", "ada", "amara", "ken", "mira", "tomas", "yara"];

/** One mail for each guest, as the calendar sends them. */
export const invitations = (outcome: Mail, guests: number): Mail[] =>
	GUESTS.slice(0, guests).map((guest) => ({
		...outcome,
		outboxMessageId: `out-invitation-${guest}`,
		toAddresses: [`${guest}@example.org`],
		ccAddresses: [],
		subject: "Invitation: Team lunch",
		textBody: "Team lunch\nWednesday 10 June 2026, 12:30\nThe canteen",
	}));

/** The first address, and how many more people may have the mail. */
export const recipientsOf = (mail: Mail): string => {
	const [first = "No recipients", ...others] = [
		...(mail.toAddresses ?? []),
		...(mail.ccAddresses ?? []),
		...(mail.bccAddresses ?? []),
	];
	return others.length > 0 ? `${first}\u00a0+${others.length}` : first;
};

/** Three addresses at most, each of them once. */
const addressesOf = (mails: Mail[]): string => {
	const addresses = [...new Set(mails.map(recipientsOf))];
	const others = addresses.length - 3;
	return new Intl.ListFormat("en-GB").format([
		...addresses.slice(0, 3),
		...(others > 0 ? [`${others} more`] : []),
	]);
};

const notice = (
	mails: Mail[],
	kind: Pick<PageBannerEntry, "id" | "severity">,
	one: string,
	several: string,
): PageBannerEntry[] => {
	const [first] = mails;
	if (!first) return [];
	return [
		mails.length === 1
			? {
					...kind,
					title: one,
					detail: `"${first.subject || "No subject"}" to ${recipientsOf(first)}`,
					retryLabel: "Open message",
				}
			: {
					...kind,
					title: `${mails.length} ${several}`,
					detail: `To ${addressesOf(mails)}`,
					retryLabel: "Open Outbox",
				},
	];
};

/** What happened and to which mail. At most one notice of each kind. */
export const noticesOf = (mails: Mail[]): PageBannerEntry[] => [
	...notice(
		mails.filter((mail) => wordIdOf(mail) === "notSent"),
		{ id: "not-sent", severity: "error" },
		"Message not sent",
		"messages not sent",
	),
	...notice(
		mails.filter((mail) => wordIdOf(mail) === "mayHaveBeenSent"),
		{ id: "may-have-been-sent", severity: "warning" },
		"Message may have been sent",
		"messages may have been sent",
	),
];
