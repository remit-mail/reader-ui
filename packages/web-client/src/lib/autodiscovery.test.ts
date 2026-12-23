import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import {
	discoverSettings,
	getAppPasswordUrl,
	getDiscoveryStatusMessage,
} from "./autodiscovery.js";

// Provider table unit tests for top 5 providers (no network calls)
describe("autodiscovery provider table", () => {
	it("returns heuristic for unknown domain", async () => {
		// Use a clearly fake domain — network calls will fail/timeout
		// In the test environment there's no network, so it falls to heuristic
		const result = await discoverSettings(
			"user@no-such-domain-xyz123.test",
			100,
		);
		assert.ok(result, "should return heuristic result");
		assert.equal(result.source, "heuristic");
		assert.equal(result.imap.host, "imap.no-such-domain-xyz123.test");
		assert.equal(result.smtp.host, "smtp.no-such-domain-xyz123.test");
	});

	it("returns null for invalid email", async () => {
		const result = await discoverSettings("not-an-email");
		assert.equal(result, null);
	});
});

describe("autodiscovery lookups", () => {
	afterEach(() => mock.restoreAll());

	const answerWith = (body: string) =>
		mock.method(globalThis, "fetch", async () => new Response(body));

	const config = (...servers: [kind: string, host: string, socket: string][]) =>
		`<clientConfig><emailProvider>${servers
			.map(([kind, host, socket]) => {
				const tag = kind === "imap" ? "incomingServer" : "outgoingServer";
				return `<${tag} type="${kind}"><hostname>${host}</hostname><port>1</port><socketType>${socket}</socketType></${tag}>`;
			})
			.join("")}</emailProvider></clientConfig>`;

	it("sends the domain and no other part of the address", async () => {
		const lookup = answerWith("");
		await discoverSettings("someone@Provider.test");
		assert.deepEqual(
			lookup.mock.calls.map((call) => call.arguments[0]),
			[
				"https://autoconfig.thunderbird.net/v1.1/provider.test",
				"https://autoconfig.provider.test/mail/config-v1.1.xml",
			],
		);
	});

	it("asks nobody about text that is not one address", async () => {
		const lookup = answerWith("");
		for (const text of [
			"a@one.test,b@two.test",
			"a@one.test, b@two.test",
			"a@one.test;b@two.test",
			"a@one.test b@two.test",
			"A Person <a@one.test>",
			"a@one.test/b",
			"a@b@one.test",
			"a@",
		]) {
			assert.equal(await discoverSettings(text), null, text);
		}
		assert.equal(lookup.mock.callCount(), 0);
	});

	it("takes the first servers that keep the password encrypted", async () => {
		answerWith(
			config(
				["imap", "plain.test", "plain"],
				["imap", "upgrade.test", "STARTTLS"],
				["imap", "imap.test", "SSL"],
				["smtp", "plain.test", "plain"],
				["smtp", "smtp.test", "STARTTLS"],
			),
		);
		assert.deepEqual(await discoverSettings("someone@provider.test"), {
			imap: { host: "imap.test", port: 1, security: "tls" },
			smtp: { host: "smtp.test", port: 1, security: "starttls" },
			source: "mozilla-autoconfig",
		});
	});

	it("leaves the servers to the user when a published one is not encrypted", async () => {
		for (const servers of [
			config(["imap", "h.test", "plain"], ["smtp", "h.test", "SSL"]),
			config(["imap", "h.test", "STARTTLS"], ["smtp", "h.test", "SSL"]),
			config(["imap", "h.test", "SSL"], ["smtp", "h.test", "plain"]),
		]) {
			answerWith(servers);
			const result = await discoverSettings("someone@provider.test");
			assert.equal(result?.source, "heuristic");
			mock.restoreAll();
		}
	});
});

describe("getDiscoveryStatusMessage", () => {
	it("includes domain in message", () => {
		const msg = getDiscoveryStatusMessage("user@fastmail.com");
		assert.ok(msg.includes("fastmail.com"), "should include domain");
	});
});

describe("getAppPasswordUrl", () => {
	it("returns Gmail app password URL", () => {
		const url = getAppPasswordUrl("user@gmail.com");
		assert.ok(url?.includes("google.com"), "should include google.com");
	});

	it("returns undefined for unknown domain", () => {
		const url = getAppPasswordUrl("user@unknown-provider.test");
		assert.equal(url, undefined);
	});
});
