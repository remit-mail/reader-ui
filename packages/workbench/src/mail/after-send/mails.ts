import type { PageBannerEntry } from "@remit/ui";
import {
	MINUTE,
	NOW,
	outboxMessage,
	PERSONAL,
} from "@/mocks/story-frame/mail-world";

export type Mail = ReturnType<typeof outboxMessage>;

const mail = (
	seed: Omit<Parameters<typeof outboxMessage>[0], "accountId">,
	sentAt?: number,
): Mail => ({ ...outboxMessage({ ...seed, accountId: PERSONAL }), sentAt });

export type WordId = "sent" | "notSent" | "mayHaveBeenSent" | "sentNotFiled";

/** Which of the four words a mail gets. A notice goes by the same word. */
export const wordIdOf = ({ status, sentAt }: Mail): WordId => {
	if (status === "failed" || status === "blocked") return "notSent";
	if (status !== "unfiled") return "sent";
	return sentAt ? "sentNotFiled" : "mayHaveBeenSent";
};

const TIMED_OUT = "SMTP connection timed out";
// These two are what remit's workers write, word for word.
const STOPPED =
	"Sending stopped before the result was stored, so this message may already have been delivered. Check with the recipient before sending it again.";
const NOT_FILED =
	"Sent, but not filed: this account has no folder appointed to the Sent role and none that a Sent folder could be recognised by. Appoint one in the account's folder settings and later messages will be filed there.";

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
	lastError: TIMED_OUT,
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

export const sentNotFiled = mail(
	{
		id: "minutes",
		to: "ken@example.org",
		subject: "Minutes",
		body: "Hi Ken,\n\nThe minutes of Tuesday, as promised.\n\nAlice",
		status: "unfiled",
		ago: 89 * MINUTE,
		lastError: NOT_FILED,
	},
	NOW - 89 * MINUTE,
);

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

export const recipientsOf = ({ toAddresses }: Mail): string => {
	const [first = "No recipients", ...others] = toAddresses ?? [];
	return others.length > 0 ? `${first} +${others.length}` : first;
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

const oneMail = (mail: Mail): string =>
	`"${mail.subject || "No subject"}" to ${recipientsOf(mail)}. ${mail.lastError}`;

/** At most one notice of each kind. */
export const noticesOf = (mails: Mail[]): PageBannerEntry[] => {
	const failed = mails.filter((mail) => wordIdOf(mail) === "notSent");
	const unknown = mails.filter((mail) => wordIdOf(mail) === "mayHaveBeenSent");
	const notices: PageBannerEntry[] = [];
	if (failed.length > 0)
		notices.push({
			id: "not-sent",
			severity: "error",
			title:
				failed.length === 1
					? "Message not sent"
					: `${failed.length} messages not sent`,
			detail:
				failed.length === 1
					? failed.map(oneMail).join()
					: `To ${addressesOf(failed)}. The Outbox says why.`,
			retryLabel: failed.length === 1 ? "Open message" : "Open Outbox",
			reportHref: "https://github.com/remit-mail/reader/issues/new",
		});
	if (unknown.length > 0)
		notices.push({
			id: "may-have-been-sent",
			severity: "warning",
			title:
				unknown.length === 1
					? "Message may have been sent"
					: `${unknown.length} messages may have been sent`,
			detail:
				unknown.length === 1
					? unknown.map(oneMail).join()
					: `To ${addressesOf(unknown)}. Check with them before you send again.`,
			retryLabel: unknown.length === 1 ? "Open message" : "Open Outbox",
		});
	return notices;
};
