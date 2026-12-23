import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	redactAddress,
	redactRoute,
	redactStack,
	redactText,
} from "./report-redaction";

// A deploy serves the API under this path; the test setup serves it at the root.
globalThis.__REMIT_CONFIG__ = { apiUrl: "/api" };

const ID = "0a1b2c3d4e5f6g7h8i9j0k1l2";
const APP = "https://app.example.com";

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
		"for (alice/team@example.com), again": "for ({email}), again",
		"for `ali`ce@example.com`": "for `{email}`",
		'to "alice example"@example.com': "to {email}",
		"to jürgen@exämple.example": "to {email}",
		"to alice@localhost: refused": "to {email}: refused",
		"to alice@192.0.2.1 or alice@[192.0.2.1]": "to {email} or {email}]",
		"bounce+alice=example.com@lists.example.org": "{email}",
		"alice%2540example%2Ecom": "{email}",
		"mailto:alice@example.com": "mailto:{email}",
	});
});

describe("redactText leaves nothing of a word behind an address", () => {
	cases(redactText, {
		"GET /mail/inbox?from=alice%40example.com&q=private": "GET /{path}?{query}",
		"GET /mail/inbox?from=alice@example.com&q=private.": "GET /{path}?{query}.",
		"mail/inbox?from=alice@example.com&q=private": "{email}",
		"from=alice%40example.com&q=private": "{email}",
		"alice@example.com/private?q=private#private": "{email}",
		"alice@example.com:private": "{email}",
		"alice@example.com+private;private": "{email}",
		"/alice/team@example.com/private": "/{path}",
		'?from=alice@example.com&q="private words" failed': "{email} failed",
	});
});

describe("redactText takes out ids and queries", () => {
	cases(redactText, {
		[`Message not found: ${ID}`]: "Message not found: {id}",
		[`GET /api/messages/${ID}/raw?part=private failed`]:
			"GET /api/messages/{messageId}/raw?{query} failed",
		"at https://app.example.com/mail/inbox?q=tax%20return#private":
			"at https://app.example.com/{path}?{query}",
		'at https://app.example.com/mail?q="private words"&x=y':
			"at https://app.example.com/{path}?{query}",
		"imap://alice:private@imap.example.com/private":
			"imap://imap.example.com/{path}",
		"//app.example.com/mail?q=private": "/{path}?{query}",
		"/?q=private": "/?{query}",
		"at /#private": "at /",
		"mail/inbox?private": "{query}",
		"mail/inbox#private": "{query}",
		"../mail/private": "/{path}",
		"mail/inbox?q=private&x=y": "{query}",
		"q=private&x=private": "{query}",
		"next=%2Fmail%2Finbox%3Fq%3Dprivate": "{query}",
		"file:///home/alice/private.js": "file:///{path}",
	});
});

describe("redactText names no script", () => {
	cases(redactText, {
		"Failed to load https://files.example.com/assets/payroll.js":
			"Failed to load https://files.example.com/{path}",
		[`Failed to load ${APP}/assets/index-Bx12Zq9k.js:4:211`]: `Failed to load ${APP}/{path}`,
		"Failed to load /assets/index-Bx12Zq9k.js": "Failed to load /{path}",
	});
});

describe("redactText keeps plain words and a correlation id", () => {
	const kept = [
		"Fatal: boom [2f1c7a52-6a0e-4c1b-9d55-0c8b7e1f4a63]",
		"Root=1-67891233-abcdef012345678912345678",
		"Cannot read properties of undefined (reading 'x') and/or image/png",
		"status=Failed syncStatus=Pending, 100% of 3 & more? yes",
		"react@19.2.0",
	];
	cases(redactText, Object.fromEntries(kept.map((text) => [text, text])));
});

describe("redactStack", () => {
	const redact = (stack: string) => redactStack(stack, APP);

	describe("keeps this app's own build files in a frame", () => {
		const kept = [
			`    at sync (${APP}/assets/index-Bx12Zq9k.js:4:211)`,
			`    at async Object.sync [as run] (${APP}/assets/index-Bx12Zq9k.js:4:211)`,
			`    at ${APP}/assets/_threadId-D-_2Zq9k.js:4:211`,
			`async*foo/<@${APP}/assets/index-Bx12Zq9k.js:4:211`,
			`@${APP}/assets/index-Bx12Zq9k.js:4:211`,
			"    at Array.map (<anonymous>)",
		];
		cases(redact, Object.fromEntries(kept.map((line) => [line, line])));
	});

	describe("names no other script", () => {
		cases(redact, {
			"    at f (https://files.example.com/assets/index-Bx12Zq9k.js:4:211)":
				"    at f (https://files.example.com/{path})",
			[`    at f (${APP}/assets/payroll.js:4:211)`]: `    at f (${APP}/{path})`,
			[`    at f (${APP}/content/index-Bx12Zq9k.js:4:211)`]: `    at f (${APP}/{path})`,
			[`    at f (${APP}/assets/../private-Bx12Zq9k.js:4:211)`]: `    at f (${APP}/{path})`,
			[`Error: ${APP}/assets/index-Bx12Zq9k.js:4:211`]: `Error: ${APP}/{path}`,
			"Error: no alice@example.com\n    at alice@example.com":
				"Error: no {email}\n    at {email}",
		});
	});
});

describe("redactAddress writes only the words of a known endpoint", () => {
	cases(redactAddress, {
		"/api/auth/sign-in/email": "/api/auth/sign-in/email",
		"/api/messages/move": "/api/messages/move",
		"/api/people/invites/alice%40example.com": "/api/people/invites/{email}",
		"/api/people/invites/alice/more": "/{path}",
		"/unknown/words": "/{path}",
		"/api/messages/private.js": "/api/messages/{messageId}",
	});
});

it("names a page only by a route id the app has", () => {
	assert.equal(redactRoute("/mail/brief/$"), "/mail/brief/$");
	assert.equal(redactRoute("/mail/brief/private"), "/{path}");
	assert.equal(redactRoute(undefined), "/{path}");
});

it("leaves a long line without an address as it is", () => {
	const line = "a1".repeat(10_000);
	assert.equal(redactText(line), line);
});
