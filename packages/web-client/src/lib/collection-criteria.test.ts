/**
 * What the Starred view asks the server for.
 *
 * #308: the chips became query parameters, and the tokens that ask for the same
 * thing have to travel the same way. A token evaluated over the pages loaded so
 * far reintroduces the defect one control down — the field would show an empty
 * list for a category whose starred mail sits below the newest page, while the
 * chip beside it showed the mail.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	collectionCriteria,
	listReach,
	STARRED,
	UNIFIED_INBOX,
} from "./collection-criteria.js";
import type { InboxFilterCriteria } from "./inbox-filters.js";
import { parseSearchTokens, type SearchToken } from "./search-tokens.js";

const NO_CHIPS: InboxFilterCriteria = {
	category: "all",
	attributes: new Set<string>(),
};

const chips = (
	category: string,
	attributes: string[] = [],
): InboxFilterCriteria => ({ category, attributes: new Set(attributes) });

const tokensOf = (query: string): SearchToken[] =>
	parseSearchTokens(query, {
		accountsByName: new Map([["alice", "acc_1"]]),
		mailboxesByName: new Map([["sent", "mb2"]]),
	}).tokens;

const criteriaOf = (query: string, filters = NO_CHIPS) =>
	collectionCriteria(STARRED, filters, tokensOf(query)).criteria;

const residualTypes = (query: string, filters = NO_CHIPS) =>
	collectionCriteria(STARRED, filters, tokensOf(query)).residual.map(
		(t) => t.type,
	);

describe("collectionCriteria", () => {
	test("a typed token asks for exactly what its chip asks for", () => {
		assert.deepEqual(
			criteriaOf("is:unread"),
			criteriaOf("", chips("all", ["unread"])),
		);
		assert.deepEqual(
			criteriaOf("has:attachment"),
			criteriaOf("", chips("all", ["attachment"])),
		);
		assert.deepEqual(
			criteriaOf("category:personal"),
			criteriaOf("", chips("personal")),
		);
	});

	test("carries the row criteria as parameters", () => {
		assert.deepEqual(criteriaOf("is:unread"), { unread: true });
		assert.deepEqual(criteriaOf("is:read"), { unread: false });
		assert.deepEqual(criteriaOf("has:attachment"), { attachments: true });
		assert.deepEqual(criteriaOf("category:social"), { category: ["social"] });
	});

	test("leaves nothing carried in the residue", () => {
		assert.deepEqual(
			residualTypes("is:unread has:attachment category:personal"),
			[],
		);
	});

	// The view is starred mail, so the request always carries `starred`. A token
	// asking for what the request already asks for is answered, not re-applied.
	test("answers is:starred from the view itself", () => {
		assert.deepEqual(residualTypes("is:starred"), []);
	});

	// #1128: the free-text parameter matches subject and From at once, so
	// neither token could be asked for on its own. Both applied over the pages
	// already fetched, and a starred collection is paged — a match below them
	// never appeared. Each has its own parameter now.
	test("from: and subject: travel as parameters", () => {
		assert.deepEqual(criteriaOf("from:alice"), { from: "alice" });
		assert.deepEqual(residualTypes("from:alice"), []);
		assert.deepEqual(criteriaOf("subject:invoice"), { subject: "invoice" });
		assert.deepEqual(residualTypes("subject:invoice"), []);
	});

	// Applied after the rows are folded into conversations, a folder or a date
	// would lose the match behind a newer message of the same conversation.
	test("before: and after: travel as the instants they name", () => {
		const { criteria, residual } = collectionCriteria(
			STARRED,
			NO_CHIPS,
			tokensOf("after:2026-01-01 before:2026-02-01"),
		);
		assert.deepEqual(criteria, {
			after: "2026-01-01T00:00:00.000Z",
			before: "2026-02-01T00:00:00.000Z",
		});
		assert.deepEqual(residual, []);
	});

	test("account: and in: travel as parameters", () => {
		assert.deepEqual(criteriaOf("account:alice in:sent"), {
			accountId: "acc_1",
			mailboxId: "mb2",
		});
		assert.deepEqual(residualTypes("account:alice in:sent"), []);
	});

	// One parameter per field, so only the first value can be expressed.
	test("a second subject: stays residue", () => {
		assert.deepEqual(criteriaOf("subject:one subject:two"), {
			subject: "one",
		});
		assert.deepEqual(residualTypes("subject:one subject:two"), ["subject"]);
	});

	test("the chip wins over a token that contradicts it", () => {
		const { criteria, residual } = collectionCriteria(
			STARRED,
			chips("all", ["unread"]),
			tokensOf("is:read"),
		);
		assert.equal(criteria.unread, true);
		assert.deepEqual(
			residual.map((t) => t.type),
			["isRead"],
		);
	});

	test("a cleared category sets no category parameter", () => {
		assert.deepEqual(criteriaOf("", NO_CHIPS), {});
	});
});

test("a list reaches as far as the server looks, or one folder it names", () => {
	const label = { labelId: "l1" };
	assert.equal(listReach(UNIFIED_INBOX, {}), "folder");
	assert.equal(listReach(UNIFIED_INBOX, { starred: true }), "starred");
	assert.equal(listReach(UNIFIED_INBOX, { query: "plan" }), "search");
	assert.equal(listReach(STARRED, { query: "plan" }), "starred");
	assert.equal(listReach(label, {}), "search");
	for (const collection of [UNIFIED_INBOX, STARRED, label])
		assert.equal(
			listReach(collection, { query: "plan", mailboxId: "mb2" }),
			"folder",
		);
});
