/**
 * The search params each mail list validates.
 *
 * `q` lives on the parent `/mail` route, but a child's `validateSearch` is
 * authoritative for its own URL, so a child that omits `q` strips it: typing a
 * query on that list does nothing and the query is lost on the next navigation.
 * Every list extends the same base rather than re-declaring the param, so there
 * is one place for it to be right.
 */
import { z } from "zod";
import { wizardEntryValue, wizardStepValue } from "../routing/wizard-history";

/** What every list carries, whatever else it carries. */
const listSearch = z.object({ q: z.string().optional() });

/**
 * The unified inbox's open thread and the message inside it are path segments
 * (`/mail/inbox/<thread>/<message>`), so the query carries nothing but the
 * search. An old link's selection params are dropped here, which is what
 * "tolerated and ignored" means.
 */
export const inboxSearchSchema = listSearch.extend({});

/** The same, for `/mail/flagged/<thread>/<message>`. */
export const flaggedSearchSchema = listSearch.extend({});

/** The same, for `/mail/label/<label>/<thread>/<message>`. */
export const labelSearchSchema = listSearch.extend({});

/**
 * The outbox's open message is a path segment
 * (`/mail/outbox/draft/<outboxMessageId>`), so the query carries nothing but
 * the search. An old link's selection param is dropped here.
 */
export const outboxSearchSchema = listSearch.extend({});

/**
 * A folder's open thread and the message inside it are path segments
 * (`/mail/<mailbox>/<thread>/<message>`), so the query carries nothing but the
 * search.
 */
export const mailboxSearchSchema = listSearch.extend({});

/**
 * `/mail` itself only redirects to the unified inbox, so it accepts what the
 * unified inbox accepts and hands it straight on.
 */
export const mailIndexSearchSchema = inboxSearchSchema;

/**
 * The `/mail` layout's own search: the query, plus the selection wizard's step
 * (#477 clause 1.6) and the affordance that opened it, so a reload lands back on
 * the walk it was in. The router owns history, so the step is a validated
 * search param rather than a raw pushState entry.
 */
export const mailSearchSchema = listSearch.extend({
	wizard: wizardStepValue,
	wizardFrom: wizardEntryValue,
});

/** Every list's schema, by the path it validates. */
export const mailListSearchSchemas = {
	"/mail/inbox": inboxSearchSchema,
	"/mail/flagged": flaggedSearchSchema,
	"/mail/outbox": outboxSearchSchema,
	"/mail/$mailboxId": mailboxSearchSchema,
	"/mail/label/$labelId": labelSearchSchema,
} as const;

export const composeSeedSearch = z.object({ body: z.string().optional() });

export type ComposeSeed = Required<z.infer<typeof composeSeedSearch>>;

export const withoutComposeSeed = (
	prev: Record<string, unknown>,
): Record<string, unknown> => {
	const { body: _seed, ...rest } = prev;
	return rest;
};

export const replySearchSchemas = {
	inbox: inboxSearchSchema.extend(composeSeedSearch.shape),
	flagged: flaggedSearchSchema.extend(composeSeedSearch.shape),
	mailbox: mailboxSearchSchema.extend(composeSeedSearch.shape),
	label: labelSearchSchema.extend(composeSeedSearch.shape),
} as const;
