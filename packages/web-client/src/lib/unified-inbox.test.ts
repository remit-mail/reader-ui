import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { makeAccount } from "../test-support/fixtures";
import { accountTags, unifiedInboxUnread } from "./unified-inbox";

describe("accountTags", () => {
	it("names each account by what stands before the @", () => {
		const tags = accountTags([
			{ accountId: "a", email: "alice@example.com" },
			{ accountId: "b", email: "alice.tan@acme.example" },
		]);
		assert.deepEqual([...tags.values()], ["alice", "alice.tan"]);
	});

	it("names the domain where two accounts share a name", () => {
		const tags = accountTags([
			{ accountId: "a", email: "info@example.com" },
			{ accountId: "b", email: "info@example.org" },
			{ accountId: "c", email: "alice@example.com" },
		]);
		assert.deepEqual(
			[...tags.values()],
			["example.com", "example.org", "alice"],
		);
	});

	it("tags nothing when there is one account", () => {
		assert.equal(
			accountTags([{ accountId: "a", email: "alice@example.com" }]).size,
			0,
		);
	});
});

describe("unifiedInboxUnread", () => {
	it("adds up the inboxes of the accounts that are not muted", () => {
		const account = (accountId: string, muted: boolean) =>
			makeAccount({
				accountId,
				folderAppointments: [
					{ role: "Inbox", source: "Appointed", mailboxId: `${accountId}-in` },
				],
				...(muted ? { muted: { value: true, setAt: 0 } } : {}),
			});
		assert.equal(
			unifiedInboxUnread(
				[account("a", false), account("b", false), account("c", true)],
				[
					{ mailboxId: "a-in", unseenCount: 5 },
					{ mailboxId: "a-news", unseenCount: 40 },
					{ mailboxId: "b-in", unseenCount: 4 },
					{ mailboxId: "c-in", unseenCount: 31 },
				],
			),
			9,
		);
	});
});
