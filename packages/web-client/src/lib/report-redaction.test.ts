import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { redactAddress, redactText } from "./report-redaction";

const ID = "0a1b2c3d4e5f6g7h8i9j0k1l2";

const cases = (
	redact: (text: string) => string,
	expected: Record<string, string>,
) => {
	for (const [input, output] of Object.entries(expected)) {
		it(input, () => assert.equal(redact(input), output));
	}
};

describe("redactText takes out email addresses", () => {
	cases(redactText, {
		"Couldn't sync alice@example.com.": "Couldn't sync {email}.",
		"for 'o'brien+tag@mail.example.com'": "for '{email}'",
		'to "alice example"@example.com': "to {email}",
		"to jürgen@exämple.example": "to {email}",
		"to alice@localhost: refused": "to {email}: refused",
		"to alice@192.0.2.1, alice@[192.0.2.1]": "to {email}, {email}",
		"bounce+alice=example.com@lists.example.org": "{email}",
		"q=alice%40example.com": "{email}",
		"alice%2540example%2Ecom": "{email}",
		"mailto:alice@example.com": "mailto:{email}",
		"imap://alice%40example.com:pw@imap.example.com/x":
			"imap://imap.example.com/x",
	});
});

describe("redactText takes out ids and search words", () => {
	cases(redactText, {
		[`Message not found: ${ID}`]: "Message not found: {id}",
		[`GET /api/messages/${ID}/raw failed`]: "GET /api/messages/{id}/raw failed",
		"at https://app.example.com/mail/inbox?q=tax%20return&from=bank":
			"at https://app.example.com/mail/inbox?q={value}&from={value}",
	});
});

describe("redactText keeps what a stack and a correlation id say", () => {
	const kept = [
		"at sync (https://app.example.com/assets/index-Bx12Zq9.js:4:211)",
		"sync@https://app.example.com/assets/index-Bx12Zq9.js:4:211",
		"async*foo/<@http://localhost:5173/src/lib/api.ts:12:5",
		"Fatal: boom [2f1c7a52-6a0e-4c1b-9d55-0c8b7e1f4a63]",
		"Root=1-67891233-abcdef012345678912345678",
		"Cannot read properties of undefined (reading 'x') and/or image/png",
		"react@19.2.0",
	];
	cases(redactText, Object.fromEntries(kept.map((text) => [text, text])));
	cases(redactText, {
		"at f (http://localhost:5173/src/lib/api.ts?t=17:12:5)":
			"at f (http://localhost:5173/src/lib/api.ts:12:5)",
	});
});

describe("redactAddress keeps the kind of route", () => {
	cases(redactAddress, {
		"https://app.example.com/mail/inbox#intelligence":
			"https://app.example.com/mail/inbox#intelligence",
		[`/mail/label/${ID}/${ID}`]: "/mail/label/{id}/{id}",
		"/reset-password/q8Zr2w1kVb0x": "/reset-password/{id}",
		"/calendar/week/2026-01-05": "/calendar/week/{id}",
		"/settings/default-invitation-sender":
			"/settings/default-invitation-sender",
		"https://app.example.com/?tax+return#access_token=secret":
			"https://app.example.com/",
		"/mail/a b/alice@example.com": "/mail/{id}/{id}",
	});
});

it("reads a long line without an address in linear time", () => {
	const line = "a1".repeat(100_000);
	const startedAt = performance.now();
	assert.equal(redactText(line), line);
	assert.ok(performance.now() - startedAt < 5_000);
});
