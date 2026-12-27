import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mayHaveBeenSent, notSent } from "../mocks/story-frame/outbox-mails.js";
import { needsALook, outboxWord, recipientsOf } from "./outbox-status.js";

const sentAt = 1_750_000_000_000;

describe("the word of a mail, and whether it counts beside Outbox", () => {
	const cases = [
		[{ status: "queued" }, "sent", false],
		[{ status: "sending" }, "sent", false],
		[{ status: "failed" }, "notSent", true],
		[{ status: "blocked" }, "notSent", true],
		[{ status: "failed", mayHaveArrived: false }, "notSent", true],
		// An earlier attempt may have delivered it.
		[{ status: "failed", mayHaveArrived: true }, "mayHaveBeenSent", true],
		[{ status: "blocked", mayHaveArrived: true }, "mayHaveBeenSent", true],
		[{ status: "unfiled" }, "mayHaveBeenSent", true],
		[{ status: "unfiled", mayHaveArrived: true }, "mayHaveBeenSent", true],
		// The server says it of every unfiled mail, also of one that went out.
		[{ status: "unfiled", sentAt }, "sentNotFiled", false],
		[
			{ status: "unfiled", sentAt, mayHaveArrived: true },
			"sentNotFiled",
			false,
		],
	] as const;
	for (const [mail, word, counts] of cases)
		it(`${JSON.stringify(mail)} is ${word}`, () => {
			assert.equal(outboxWord(mail), word);
			assert.equal(needsALook({ ...notSent, ...mail }), counts);
		});

	it("doesn't count a draft that may have arrived before it was edited", () => {
		const draft = {
			...notSent,
			status: "draft",
			mayHaveArrived: true,
		} as const;
		assert.equal(needsALook(draft), false);
	});
});

describe("recipientsOf", () => {
	it("counts everybody in To, Cc and Bcc", () => {
		assert.equal(recipientsOf(notSent), "jonas@example.org");
		assert.equal(
			recipientsOf({ ...mayHaveBeenSent, bccAddresses: ["ken@example.org"] }),
			"amara@example.org\u00a0+2",
		);
	});
});
