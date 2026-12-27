/** Mails after Send, one for each word the app has for them. */
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { MINUTE, outboxMessage, PERSONAL } from "./mail-world";

type Mail = RemitImapOutboxMessageResponse;

export const sent = outboxMessage({
	id: "planning",
	accountId: PERSONAL,
	to: "ada@example.com",
	subject: "Re: Q3 planning",
	body: "Thursday works for me. I'll bring the numbers.",
	status: "queued",
	ago: 40 * MINUTE,
});

export const notSent = outboxMessage({
	id: "review",
	accountId: PERSONAL,
	to: "jonas@example.org",
	subject: "Design review notes",
	body: "Hi Jonas,\n\nHere are the notes from this morning. The header stays as it is, and we look at the search again next week.\n\nAlice",
	status: "failed",
	ago: 58 * MINUTE,
	lastError:
		"Remit couldn't connect to the mail server. Send this message again later.",
});

export const mayHaveBeenSent: Mail = {
	...outboxMessage({
		id: "lease",
		accountId: PERSONAL,
		to: "amara@example.org",
		subject: "Signed lease",
		body: "Hi Amara,\n\nThe lease is signed. The first of the month works for us.\n\nAlice",
		status: "unfiled",
		ago: 70 * MINUTE,
		lastError:
			"Sending stopped before the result was stored, so this message may already have been delivered. Check with the recipient before sending it again.",
	}),
	ccAddresses: ["mira@example.org"],
	mayHaveArrived: true,
};

export const sentNotFiled: Mail = {
	...outboxMessage({
		id: "minutes",
		accountId: PERSONAL,
		to: "ken@example.org",
		subject: "Minutes",
		body: "Hi Ken,\n\nThe minutes of Tuesday, as promised.\n\nAlice",
		status: "unfiled",
		ago: 89 * MINUTE,
		sentAgo: 89 * MINUTE,
		lastError:
			"This message was sent, but remit found no Sent folder in this account for the copy. Choose one in Settings for your next messages.",
	}),
	mayHaveArrived: true,
};

export const oneOfEach = [sent, notSent, mayHaveBeenSent, sentNotFiled];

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
