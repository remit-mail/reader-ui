import type {
	RemitImapOutboxMessageResponse,
	RemitImapOutboxMessageStatus,
} from "@remit/api-http-client/types.gen.ts";
import type { OutboxStatus } from "@remit/ui";

/**
 * The status an outbox message shows, or null for a draft (drafts live in a
 * separate view).
 *
 * The API's `unfiled` has two meanings, and `sentAt` tells them apart: with it
 * the message went out and only its copy in Sent is missing, without it remit
 * can't account for the message.
 */
export const outboxDisplayStatus = ({
	status,
	sentAt,
}: Pick<
	RemitImapOutboxMessageResponse,
	"status" | "sentAt"
>): OutboxStatus | null => {
	if (status === "draft") return null;
	if (status === "unfiled" && !sentAt) return "unconfirmed";
	return status;
};

/**
 * Whether a status carries a `lastError` worth surfacing in the UI.
 *
 * Critically: `sent` is NOT included. A successful send must never display
 * a stale lastError — that is the contradictory "green check + 'SMTP not
 * configured'" UI bug from issue #192. `unfiled` is: the message was
 * sent but not filed, or may have been sent, and the reason is the whole
 * point of the row still being there.
 */
export const showsLastError = (status: RemitImapOutboxMessageStatus): boolean =>
	status === "failed" || status === "blocked" || status === "unfiled";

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

/** Remit took the mail over. In every other status it is still the person's to send. */
export const remitHasMail = (status: RemitImapOutboxMessageStatus): boolean =>
	status !== "draft" && status !== "failed" && status !== "blocked";
