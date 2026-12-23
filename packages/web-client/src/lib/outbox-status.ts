import type { RemitImapOutboxMessageStatus } from "@remit/api-http-client/types.gen.ts";

/**
 * Whether a status carries a `lastError` worth surfacing in the UI.
 *
 * Critically: `sent` is NOT included. A successful send must never display
 * a stale lastError — that is the contradictory "green check + 'SMTP not
 * configured'" UI bug from issue #192. `unfiled` is: the message was
 * delivered but could not be filed, and the reason is the whole point of
 * the row still being there.
 */
export const showsLastError = (status: RemitImapOutboxMessageStatus): boolean =>
	status === "failed" || status === "blocked" || status === "unfiled";

/**
 * Whether the outbox list view should render this row.
 *
 * `draft` belongs in the Drafts view. `sent` rows are deleted by the IMAP
 * APPEND handler (issue #178) — but until that happens we hide them from
 * the Outbox list so a successfully-sent message never appears in two
 * places at once (issue #193). `unfiled` is the settled failure of that
 * APPEND: the message is on no server folder, so the Outbox row is the only
 * copy the user has and it stays listed.
 */
export const isOutboxListRow = (
	status: RemitImapOutboxMessageStatus,
): boolean => status !== "draft" && status !== "sent";
