import type {
	RemitImapOutboxMessageResponse,
	RemitImapOutboxMessageStatus,
} from "@remit/api-http-client/types.gen.ts";
import type { OutboxWord } from "@remit/ui";

type Mail = RemitImapOutboxMessageResponse;

/**
 * What the app says about a mail in the Outbox. For the person it is sent as soon
 * as remit took it over.
 *
 * An `unfiled` mail with `sentAt` went out for sure, and only its copy in Sent is
 * missing. That comes first, because the server says `mayHaveArrived` of every
 * `unfiled` mail. It says it also when an earlier attempt can have delivered a mail
 * whose last attempt failed. A server from before that field has only `unfiled`.
 */
export const outboxWord = ({
	status,
	sentAt,
	mayHaveArrived,
}: Pick<Mail, "status" | "sentAt" | "mayHaveArrived">): OutboxWord => {
	if (status === "unfiled" && sentAt) return "sentNotFiled";
	if (mayHaveArrived || status === "unfiled") return "mayHaveBeenSent";
	if (status === "failed" || status === "blocked") return "notSent";
	return "sent";
};

/**
 * Whether the outbox list view should render this row.
 *
 * `draft` belongs in the Drafts view. `sent` rows are deleted by the IMAP
 * APPEND handler (issue #178) — but until that happens we hide them from
 * the Outbox list so a successfully-sent message never appears in two
 * places at once (issue #193). An `unfiled` message is on no server folder, so
 * the Outbox row is the only copy the user has and it stays listed.
 */
export const isOutboxListRow = (
	status: RemitImapOutboxMessageStatus,
): boolean => status !== "draft" && status !== "sent";

/** It wasn't sent, or nobody knows. These count in the number beside Outbox. */
export const needsALook = (mail: Mail): boolean => {
	if (!isOutboxListRow(mail.status)) return false;
	const word = outboxWord(mail);
	return word === "notSent" || word === "mayHaveBeenSent";
};

/** Remit took the mail over. In every other status it is still the person's to send. */
export const remitHasMail = (status: RemitImapOutboxMessageStatus): boolean =>
	status !== "draft" && status !== "failed" && status !== "blocked";

/** The first address, and how many more people may have the mail. */
export const recipientsOf = ({
	toAddresses,
	ccAddresses,
	bccAddresses,
}: Pick<Mail, "toAddresses" | "ccAddresses" | "bccAddresses">): string => {
	const [first = "No recipients", ...others] = [
		...toAddresses,
		...ccAddresses,
		...bccAddresses,
	];
	return others.length > 0 ? `${first}\u00a0+${others.length}` : first;
};
