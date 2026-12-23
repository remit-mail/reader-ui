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
			"a.b@localhost",
			"a@one..test",
			"a@.one.test",
			"a@one.test.",
			"a@-one.test",
			"a@one-.test",
		]) {
			assert.equal(await discoverSettings(text), null, text);
		}
		assert.equal(lookup.mock.callCount(), 0);
	});

	it("asks nobody about a private network, and leaves the servers to the user", async () => {
		const lookup = answerWith("");
		for (const domain of [
			"office.local",
			"mail.localhost",
			"corp.internal",
			"home.arpa",
			"nas.home.arpa",
			"192.168.1.5",
		]) {
			const result = await discoverSettings(`someone@${domain}`);
			assert.equal(result?.source, "heuristic", domain);
		}
		assert.equal(lookup.mock.callCount(), 0);
	});

	it("takes the first usable servers that keep the password encrypted", async () => {
		answerWith(`<?xml version="1.0"?>
<clientConfig version="1.1">
  <emailProvider id="provider.test">
    <incomingServer type="imap">
      <hostname>plain.provider.test</hostname>
      <port>143</port>
      <socketType>plain</socketType>
    </incomingServer>
    <incomingServer type="imap">
      <hostname>upgrade.provider.test</hostname>
      <port>143</port>
      <socketType>STARTTLS</socketType>
    </incomingServer>
    <incomingServer type="imap">
      <hostname>no-port.provider.test</hostname>
      <port>none</port>
      <socketType>SSL</socketType>
    </incomingServer>
    <incomingServer type="imap">
      <port>993</port>
      <socketType>SSL</socketType>
    </incomingServer>
    <incomingServer type="imap">
      <hostname>imap.provider.test</hostname>
      <port>993</port>
      <socketType>SSL</socketType>
    </incomingServer>
    <outgoingServer type="smtp">
      <hostname>plain.provider.test</hostname>
      <port>25</port>
      <socketType>plain</socketType>
    </outgoingServer>
    <outgoingServer type="smtp">
      <hostname>smtp.%EMAILDOMAIN%</hostname>
      <port>587</port>
      <socketType>STARTTLS</socketType>
    </outgoingServer>
  </emailProvider>
</clientConfig>`);
		assert.deepEqual(await discoverSettings("someone@provider.test"), {
			imap: { host: "imap.provider.test", port: 993, security: "tls" },
			smtp: { host: "smtp.provider.test", port: 587, security: "starttls" },
			source: "mozilla-autoconfig",
		});
	});

	it("leaves the servers to the user when IMAP is not encrypted from the start", async () => {
		answerWith(`<?xml version="1.0"?>
<clientConfig version="1.1">
  <emailProvider id="provider.test">
    <incomingServer type="imap">
      <hostname>imap.provider.test</hostname>
      <port>143</port>
      <socketType>STARTTLS</socketType>
    </incomingServer>
    <outgoingServer type="smtp">
      <hostname>smtp.provider.test</hostname>
      <port>465</port>
      <socketType>SSL</socketType>
    </outgoingServer>
  </emailProvider>
</clientConfig>`);
		const result = await discoverSettings("someone@provider.test");
		assert.equal(result?.source, "heuristic");
	});

	it("leaves the servers to the user when outgoing mail is not encrypted", async () => {
		answerWith(`<?xml version="1.0"?>
<clientConfig version="1.1">
  <emailProvider id="provider.test">
    <incomingServer type="imap">
      <hostname>imap.provider.test</hostname>
      <port>993</port>
      <socketType>SSL</socketType>
    </incomingServer>
    <outgoingServer type="smtp">
      <hostname>smtp.provider.test</hostname>
      <port>25</port>
      <socketType>plain</socketType>
    </outgoingServer>
  </emailProvider>
</clientConfig>`);
		const result = await discoverSettings("someone@provider.test");
		assert.equal(result?.source, "heuristic");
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
