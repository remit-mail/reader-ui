import assert from "node:assert";
import { describe, test } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { ThreadRowData } from "@remit/ui";
import type { SearchToken } from "./search-tokens.js";
import { matchesSearchTokens, toThreadRowData } from "./thread-rows.js";

const NO_JUNK: ReadonlySet<string> = new Set();

function threadResponse(
	overrides: Partial<RemitImapThreadMessageResponse> = {},
): RemitImapThreadMessageResponse {
	return {
		threadId: "t1",
		threadMessageId: "tm1",
		spamVerdict: { state: "NotChecked" },
		spamCleared: false,
		accountId: "acc-1",
		link: "/message/m1",
		messageId: "m1",
		accountConfigId: "cfg_1",
		mailboxId: "mb1",
		fromName: "Sender",
		fromEmail: "sender@example.com",
		subject: "Subject",
		snippet: "Snippet",
		category: "uncategorized",
		sentDate: 1767225600,
		isRead: false,
		isDeleted: false,
		hasAttachment: false,
		hasStars: false,
		star: "none",
		senderTrust: "unknown",
		status: "active",
		syncStatus: "pending",
		abandonedMutation: "none",
		muted: false,
		createdAt: 0,
		updatedAt: 0,
		...overrides,
	};
}

function row(
	overrides: Partial<ThreadRowData> & Pick<ThreadRowData, "id">,
): ThreadRowData {
	return {
		accountId: "acc_1",
		fromName: "Sender",
		fromEmail: "sender@example.com",
		subject: "Subject",
		snippet: "Snippet",
		timeLabel: "09:00",
		isRead: false,
		hasAttachment: false,
		starred: false,
		...overrides,
	};
}

describe("toThreadRowData", () => {
	// `star` is a colour, and it defaults to the "none" sentinel — starring a
	// message only flips `hasStars`. Reading the colour to decide starredness
	// made every row unstarred and left the Starred mailbox permanently empty.
	test("a message with hasStars and the default star colour is starred", () => {
		const row = toThreadRowData(
			threadResponse({ hasStars: true, star: "none" }),
			NO_JUNK,
		);
		assert.strictEqual(row.starred, true);
	});

	test("a message with a star colour is starred", () => {
		const row = toThreadRowData(
			threadResponse({ hasStars: true, star: "yellow" }),
			NO_JUNK,
		);
		assert.strictEqual(row.starred, true);
	});

	test("a message without hasStars is not starred", () => {
		const row = toThreadRowData(
			threadResponse({ hasStars: false, star: "yellow" }),
			NO_JUNK,
		);
		assert.strictEqual(row.starred, false);
	});
});

describe("matchesSearchTokens", () => {
	const from = (value: string): SearchToken => ({
		type: "from",
		raw: `from:${value}`,
		value,
	});
	const hasAttachment: SearchToken = {
		type: "hasAttachment",
		raw: "has:attachment",
	};
	const isUnread: SearchToken = { type: "isUnread", raw: "is:unread" };
	const after = (epochSeconds: number): SearchToken => ({
		type: "after",
		raw: "after:x",
		value: "x",
		epochSeconds,
	});
	const before = (epochSeconds: number): SearchToken => ({
		type: "before",
		raw: "before:x",
		value: "x",
		epochSeconds,
	});

	test("returns true with no tokens", () => {
		assert.strictEqual(matchesSearchTokens(row({ id: "1" }), []), true);
	});

	test("from: matches fromEmail or fromName, case-insensitively", () => {
		const r = row({ id: "1", fromEmail: "alice@dhl.com", fromName: "DHL" });
		assert.strictEqual(matchesSearchTokens(r, [from("DHL")]), true);
		assert.strictEqual(matchesSearchTokens(r, [from("alice@dhl")]), true);
		assert.strictEqual(matchesSearchTokens(r, [from("ups")]), false);
	});

	test("has:attachment requires hasAttachment true", () => {
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", hasAttachment: true }), [
				hasAttachment,
			]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", hasAttachment: false }), [
				hasAttachment,
			]),
			false,
		);
	});

	test("is:unread requires isRead falsy", () => {
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", isRead: false }), [isUnread]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", isRead: true }), [isUnread]),
			false,
		);
	});

	test("is:read requires isRead true", () => {
		const isRead: SearchToken = { type: "isRead", raw: "is:read" };
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", isRead: true }), [isRead]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", isRead: false }), [isRead]),
			false,
		);
	});

	test("is:starred requires starred true", () => {
		const isStarred: SearchToken = { type: "isStarred", raw: "is:starred" };
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", starred: true }), [isStarred]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1" }), [isStarred]),
			false,
		);
	});

	test("subject: matches the subject, case-insensitively", () => {
		const subject: SearchToken = {
			type: "subject",
			raw: "subject:roadmap",
			value: "RoadMap",
		};
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", subject: "Q3 roadmap" }), [subject]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "2", subject: "Invoice" }), [subject]),
			false,
		);
	});

	test("category: matches the row's category, unclassified included", () => {
		const personal: SearchToken = {
			type: "category",
			raw: "category:personal",
			value: "personal",
			category: "personal",
		};
		const unclassified: SearchToken = {
			type: "category",
			raw: "category:unclassified",
			value: "unclassified",
			category: "uncategorized",
		};
		assert.strictEqual(
			matchesSearchTokens(row({ id: "1", category: "personal" }), [personal]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "2", category: "marketing" }), [personal]),
			false,
		);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "3" }), [unclassified]),
			true,
		);
	});

	test("after:/before: compare against sentDate (ms)", () => {
		const jan15 = row({
			id: "1",
			sentDate: Date.parse("2024-01-15T00:00:00Z"),
		});
		assert.strictEqual(
			matchesSearchTokens(jan15, [
				after(Date.parse("2024-01-01T00:00:00Z") / 1000),
			]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(jan15, [
				before(Date.parse("2024-01-01T00:00:00Z") / 1000),
			]),
			false,
		);
	});

	test("a date token never matches a row with no sentDate", () => {
		const r = row({ id: "1" });
		assert.strictEqual(matchesSearchTokens(r, [after(0)]), false);
		assert.strictEqual(matchesSearchTokens(r, [before(0)]), false);
	});

	test("in: matches on mailboxId", () => {
		const r = row({ id: "1", mailboxId: "mb-archive" });
		const inToken: SearchToken = {
			type: "in",
			raw: "in:archive",
			value: "archive",
			mailboxId: "mb-archive",
		};
		assert.strictEqual(matchesSearchTokens(r, [inToken]), true);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "2", mailboxId: "mb-inbox" }), [inToken]),
			false,
		);
	});

	test("account: matches on accountId", () => {
		const r = row({ id: "1", accountId: "acc_work" });
		const accountToken: SearchToken = {
			type: "account",
			raw: "account:work",
			value: "work",
			accountId: "acc_work",
		};
		assert.strictEqual(matchesSearchTokens(r, [accountToken]), true);
		assert.strictEqual(
			matchesSearchTokens(row({ id: "2", accountId: "acc_personal" }), [
				accountToken,
			]),
			false,
		);
	});

	test("all tokens must match (AND)", () => {
		const r = row({
			id: "1",
			fromEmail: "alice@dhl.com",
			hasAttachment: true,
			isRead: false,
		});
		assert.strictEqual(
			matchesSearchTokens(r, [from("dhl"), hasAttachment, isUnread]),
			true,
		);
		assert.strictEqual(
			matchesSearchTokens(r, [
				from("dhl"),
				hasAttachment,
				isUnread,
				from("ups"),
			]),
			false,
		);
	});
});
