import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	invitations,
	mayHaveBeenSent,
	notSent,
	oneOfEach,
} from "../mocks/story-frame/outbox-mails.js";
import { outboxNotice } from "./outbox-notice.js";

describe("outboxNotice", () => {
	it("says which mail it is about when there is one", () => {
		const { title, detail, outboxMessageId } =
			outboxNotice(oneOfEach, "notSent", 0) ?? {};
		assert.equal(title, "Message not sent");
		assert.equal(detail, '"Design review notes" to jonas@example.org');
		assert.equal(outboxMessageId, notSent.outboxMessageId);
	});

	it("says it of the mail that may have been sent, and counts its Cc", () => {
		const { severity, title, detail } =
			outboxNotice(oneOfEach, "mayHaveBeenSent", 0) ?? {};
		assert.equal(severity, "warning");
		assert.equal(title, "Message may have been sent");
		assert.equal(detail, '"Signed lease" to amara@example.org\u00a0+1');
	});

	it("goes on with how many more after three addresses", () => {
		const { title, detail, outboxMessageId } =
			outboxNotice(invitations(notSent, 7), "notSent", 0) ?? {};
		assert.equal(title, "7 messages not sent");
		assert.equal(
			detail,
			"To jonas@example.org, ada@example.org, amara@example.org and 4 more",
		);
		assert.equal(outboxMessageId, undefined);
	});

	it("is only about mails that changed since somebody looked", () => {
		const again = { ...notSent, updatedAt: notSent.updatedAt + 1 };
		const seen = notSent.updatedAt;
		assert.equal(outboxNotice([notSent], "notSent", seen), undefined);
		assert.ok(outboxNotice([again], "notSent", seen));
		assert.equal(outboxNotice([mayHaveBeenSent], "notSent", 0), undefined);
	});
});
