import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { redactAddress, redactText } from "./report-redaction";

// A deploy serves the API under this path; the test setup serves it at the root.
globalThis.__REMIT_CONFIG__ = { apiUrl: "/api" };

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
		"for alice/team@example.com": "for {email}",
		"for /alice/team@example.com/secret": "for {email}/{path}",
		"for `ali`ce@example.com`": "for `{email}`",
		'to "alice example"@example.com': "to {email}",
		"to jürgen@exämple.example": "to {email}",
		"to alice@localhost: refused": "to {email}: refused",
		"to alice@192.0.2.1, alice@[192.0.2.1]": "to {email}, {email}",
		"bounce+alice=example.com@lists.example.org": "{email}",
		"q=alice%40example.com": "{email}",
		"alice%2540example%2Ecom": "{email}",
		"mailto:alice@example.com": "mailto:{email}",
		"imap://alice%40example.com:pw@imap.example.com/x":
			"imap://imap.example.com/{path}",
	});
});

describe("redactText takes out ids and search words", () => {
	cases(redactText, {
		[`Message not found: ${ID}`]: "Message not found: {id}",
		[`GET /api/messages/${ID}/raw failed`]:
			"GET /api/messages/{messageId}/raw failed",
		"at https://app.example.com/mail/inbox?q=tax%20return":
			"at https://app.example.com/mail/inbox?{query}",
	});
});

describe("redactText keeps what a stack and a correlation id say", () => {
	const kept = [
		"at sync (https://app.example.com/assets/index-Bx12Zq9.js:4:211)",
		"async*foo/<@https://app.example.com/assets/index-Bx12Zq9.js:4:211",
		"Fatal: boom [2f1c7a52-6a0e-4c1b-9d55-0c8b7e1f4a63]",
		"Root=1-67891233-abcdef012345678912345678",
		"Cannot read properties of undefined (reading 'x') and/or image/png",
		"react@19.2.0",
	];
	cases(redactText, Object.fromEntries(kept.map((text) => [text, text])));
	cases(redactText, {
		"at https://app.example.com/reset-password/secret.js:4:211":
			"at https://app.example.com/reset-password/{token}",
	});
});

describe("redactAddress writes only the words of a known route", () => {
	cases(redactAddress, {
		"/": "/",
		[`/mail/label/${ID}/${ID}`]: "/mail/label/{labelId}/{threadId}",
		"/mail/inbox/compose": "/mail/inbox/compose",
		[`/mail/inbox/compose/${ID}`]: "/mail/inbox/compose/{outboxMessageId}",
		"/reset-password/lowercasetoken": "/reset-password/{token}",
		"/reset-password/token.js": "/reset-password/{token}",
		"/calendar/week/2026-01-05": "/calendar/{view}/{date}",
		"/api/auth/sign-in/email": "/api/auth/sign-in/email",
		"/api/people/invites/alice%40example.com": "/api/people/invites/{email}",
		"/unknown/words": "/{path}",
		"https://app.example.com/mail/inbox#access_token=secret":
			"https://app.example.com/mail/inbox",
	});
});

it("leaves a long line without an address as it is", () => {
	const line = "a1".repeat(10_000);
	assert.equal(redactText(line), line);
});
