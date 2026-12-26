import assert from "node:assert";
import { describe, test } from "node:test";
import type {
	RemitImapOutboxMessageResponse,
	RemitImapThreadMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { WaitingText } from "../hooks/useSaveDraft";
import { groupDraftSections } from "./drafts.js";
import { parseSearchTokens } from "./search-tokens.js";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function outboxMessage(
	overrides: Partial<RemitImapOutboxMessageResponse> &
		Pick<RemitImapOutboxMessageResponse, "outboxMessageId" | "accountId">,
): RemitImapOutboxMessageResponse {
	return {
		fromAddress: "me@example.com",
		toAddresses: ["alice@example.com"],
		ccAddresses: [],
		bccAddresses: [],
		status: "draft",
		createdAt: 1_000_000,
		updatedAt: 1_000_000,
		...overrides,
	} as RemitImapOutboxMessageResponse;
}

function threadMessage(
	overrides: Partial<RemitImapThreadMessageResponse> &
		Pick<
			RemitImapThreadMessageResponse,
			"threadMessageId" | "threadId" | "messageId" | "accountConfigId"
		>,
): RemitImapThreadMessageResponse {
	return {
		mailboxId: "mb-drafts",
		sentDate: 1_000_000,
		isRead: false,
		hasAttachment: false,
		hasStars: false,
		isDeleted: false,
		...overrides,
	} as RemitImapThreadMessageResponse;
}

// ---------------------------------------------------------------------------
// groupDraftSections
// ---------------------------------------------------------------------------

describe("groupDraftSections", () => {
	test("returns empty array when both sources are empty", () => {
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [],
			accountId: "acc-1",
			imapThreads: [],
		});
		assert.deepStrictEqual(sections, []);
	});

	test("returns only Remit-drafts section when there are no IMAP threads", () => {
		const draft = outboxMessage({
			outboxMessageId: "d1",
			accountId: "acc-1",
			status: "draft",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [draft],
			accountId: "acc-1",
			imapThreads: [],
		});
		assert.strictEqual(sections.length, 1);
		assert.strictEqual(sections[0].id, "remit-drafts");
		assert.strictEqual(sections[0].threads.length, 1);
		assert.strictEqual(sections[0].threads[0].id, "d1");
	});

	test("returns only IMAP-drafts section when there are no Remit drafts", () => {
		const thread = threadMessage({
			threadMessageId: "tm1",
			threadId: "t1",
			messageId: "m1",
			accountConfigId: "acc-1",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [],
			accountId: "acc-1",
			imapThreads: [thread],
		});
		assert.strictEqual(sections.length, 1);
		assert.strictEqual(sections[0].id, "imap-drafts");
		assert.strictEqual(sections[0].threads.length, 1);
		assert.strictEqual(sections[0].threads[0].id, "m1");
	});

	test("returns both sections when both sources have rows", () => {
		const draft = outboxMessage({
			outboxMessageId: "d1",
			accountId: "acc-1",
			status: "draft",
		});
		const thread = threadMessage({
			threadMessageId: "tm1",
			threadId: "t1",
			messageId: "m1",
			accountConfigId: "acc-1",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [draft],
			accountId: "acc-1",
			imapThreads: [thread],
		});
		assert.strictEqual(sections.length, 2);
		assert.deepStrictEqual(
			sections.map((s) => s.id),
			["remit-drafts", "imap-drafts"],
		);
	});

	test("per-account filter: only drafts for the given accountId appear", () => {
		const draftOwner = outboxMessage({
			outboxMessageId: "d1",
			accountId: "acc-1",
			status: "draft",
		});
		const draftOther = outboxMessage({
			outboxMessageId: "d2",
			accountId: "acc-2",
			status: "draft",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [draftOwner, draftOther],
			accountId: "acc-1",
			imapThreads: [],
		});
		assert.strictEqual(sections.length, 1);
		assert.strictEqual(sections[0].threads.length, 1);
		assert.strictEqual(sections[0].threads[0].id, "d1");
	});

	test("status filter: non-draft statuses are excluded from Remit section", () => {
		const draft = outboxMessage({
			outboxMessageId: "d1",
			accountId: "acc-1",
			status: "draft",
		});
		const queued = outboxMessage({
			outboxMessageId: "q1",
			accountId: "acc-1",
			status: "queued",
		});
		const failed = outboxMessage({
			outboxMessageId: "f1",
			accountId: "acc-1",
			status: "failed",
		});
		const blocked = outboxMessage({
			outboxMessageId: "b1",
			accountId: "acc-1",
			status: "blocked",
		});
		const sending = outboxMessage({
			outboxMessageId: "s1",
			accountId: "acc-1",
			status: "sending",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [draft, queued, failed, blocked, sending],
			accountId: "acc-1",
			imapThreads: [],
		});
		assert.strictEqual(sections.length, 1);
		// Only the draft should appear
		assert.strictEqual(sections[0].threads.length, 1);
		assert.strictEqual(sections[0].threads[0].id, "d1");
	});

	test("empty sections are omitted when status filter removes all drafts", () => {
		const queued = outboxMessage({
			outboxMessageId: "q1",
			accountId: "acc-1",
			status: "queued",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [queued],
			accountId: "acc-1",
			imapThreads: [],
		});
		assert.deepStrictEqual(sections, []);
	});

	test("Remit-drafts section row id equals outboxMessageId", () => {
		const draft = outboxMessage({
			outboxMessageId: "outbox-abc",
			accountId: "acc-1",
			status: "draft",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [draft],
			accountId: "acc-1",
			imapThreads: [],
		});
		assert.strictEqual(sections[0].threads[0].id, "outbox-abc");
	});

	test("IMAP-drafts section row id equals messageId", () => {
		const thread = threadMessage({
			threadMessageId: "tm1",
			threadId: "t1",
			messageId: "msg-xyz",
			accountConfigId: "acc-1",
		});
		const sections = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [],
			accountId: "acc-1",
			imapThreads: [thread],
		});
		assert.strictEqual(sections[0].threads[0].id, "msg-xyz");
	});

	test("a draft without a subject says so", () => {
		const [section] = groupDraftSections({
			waitingTexts: [],
			outboxMessages: [
				outboxMessage({
					outboxMessageId: "ob1",
					accountId: "acc1",
					subject: "",
				}),
			],
			accountId: "acc1",
			imapThreads: [],
		});
		assert.strictEqual(section?.threads[0]?.subject, "(No subject)");
	});
});

describe("a search in Drafts", () => {
	const garden = outboxMessage({
		outboxMessageId: "garden",
		accountId: "acc-1",
		subject: "Garden day",
		toAddresses: ["alice@example.com"],
		ccAddresses: ["bob@example.com"],
		textBody: "Who brings the spades to the Café?",
		updatedAt: Date.parse("2026-03-10"),
	});
	const untitled = outboxMessage({
		outboxMessageId: "untitled",
		accountId: "acc-1",
		subject: "",
		updatedAt: Date.parse("2026-03-01"),
	});
	const unsaved: WaitingText = {
		key: "unsaved",
		place: "compose",
		keptAt: Date.parse("2026-03-12"),
		accountId: "acc-1",
		toAddresses: [],
		ccAddresses: ["carol@example.com"],
		bccAddresses: [],
		subject: "Harbour party",
		textBody: "Bring a ladder.",
		mayBeSent: false,
		isOpen: false,
		isSaving: false,
	};
	const found = (query: string) =>
		groupDraftSections({
			outboxMessages: [garden, untitled],
			waitingTexts: [unsaved],
			accountId: "acc-1",
			imapThreads: [],
			search: query ? parseSearchTokens(query) : undefined,
		}).flatMap(({ threads }) => threads.map(({ id }) => id));

	const cases: [query: string, ids: string[]][] = [
		["", ["unsaved", "garden", "untitled"]],
		["garden", ["garden"]],
		["alice", ["garden", "untitled"]],
		["bob", ["garden"]],
		["day spades", ["garden"]],
		['"garden day"', ["garden"]],
		["cafe", ["garden"]],
		["harbour", ["unsaved"]],
		["ladder carol", ["unsaved"]],
		// What a row says about a draft is not in the draft.
		["no subject", []],
		["not saved", []],
		["zq", []],
		["subject:garden", ["garden"]],
		["subject:no", []],
		["from:me@example.com", ["garden", "untitled"]],
		["garden from:bob", []],
		["is:unread", []],
		["after:2026-03-05", ["unsaved", "garden"]],
	];
	for (const [query, ids] of cases)
		test(`"${query}" shows ${ids.join(", ") || "nothing"}`, () => {
			assert.deepStrictEqual(found(query), ids);
		});
});
