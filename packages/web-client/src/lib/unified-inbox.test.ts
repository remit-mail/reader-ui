import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { accountTags } from "./unified-inbox";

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
