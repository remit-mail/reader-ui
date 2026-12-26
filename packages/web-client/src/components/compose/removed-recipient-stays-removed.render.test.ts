/**
 * The composer filled its fields from the original again each time that mail or
 * the account loaded, so somebody who was removed from Cc came back and got the
 * mail.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { type ComposeMode, ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const AUTOSAVE_MS = 2200;

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;
const otherAccount = {
	accountId: "acc-2",
	email: "second@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

/** The original as one more read of it answers: only its flags differ. */
const original = (flags: string[] = []) =>
	({
		message: { messageId: "msg-1" },
		envelope: {
			subject: "Lunch",
			messageIdValue: "<m1@example.com>",
			from: [{ normalizedEmail: "sender@example.com" }],
			replyTo: [],
			to: [
				{ normalizedEmail: account.email },
				{ normalizedEmail: "removed@example.com" },
			],
			cc: [{ normalizedEmail: "kept@example.com" }],
		},
		flags,
		references: [],
		bodyParts: [],
	}) as unknown as RemitImapDescribeMessageResponse;

interface Opened {
	mode: ComposeMode;
	account?: RemitImapAccountResponse;
	source?: RemitImapDescribeMessageResponse;
	draftId?: string;
	closed?: boolean;
}

let harness: DomHarness;
let http: HttpMock;
let stored: Record<string, unknown>;
let sent: Record<string, unknown> | undefined;
let load: (change: Partial<Opened>) => void;
/** An autosave outlives its composer, so no test opens the draft of another. */
let drafts = 0;
const nextDraft = () => `draft-${++drafts}`;

afterEach(() => {
	harness.close();
	http.restore();
});

const Composer = (opened: Opened) => {
	const [state, setState] = useState(opened);
	load = (change) => act(() => setState((now) => ({ ...now, ...change })));
	if (state.closed) return null;
	return createElement(ComposeForm, {
		mode: state.mode,
		account: state.account,
		sourceMessage: state.source,
		outboxMessageId: state.draftId,
		onDraftCreated: (draftId) => setState((now) => ({ ...now, draftId })),
		onClose: () => undefined,
	});
};

const open = async (
	opened: Partial<Opened> = {},
	accounts = [account],
): Promise<void> => {
	stored = {
		outboxMessageId: opened.draftId ?? nextDraft(),
		accountId: account.accountId,
		toAddresses: ["sender@example.com"],
		ccAddresses: ["removed@example.com", "kept@example.com"],
		bccAddresses: [],
		subject: "Re: Lunch",
		textBody: "Saved text",
		references: [],
		attachments: [],
		status: "draft",
	};
	sent = undefined;
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts };
		// An autosave outlives its composer, so one of an earlier test can still
		// arrive here. It creates a draft of its own.
		if (opened.draftId && call.path.endsWith("/outbox"))
			return { ...call.body, outboxMessageId: "draft-of-earlier-test" };
		if (call.path.endsWith("/send")) sent = stored;
		else if (call.method === "POST" || call.method === "PATCH")
			stored = { ...stored, ...call.body };
		return stored;
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(Composer, {
					mode: "reply-all",
					account,
					source: original(),
					...opened,
				}),
			),
		}),
	);
	await harness.wait(50);
};

const addressesIn = (field: string): string[] =>
	harness
		.queryAll(`[data-address-field="${field}"] [aria-label^="Remove "]`)
		.map((chip) =>
			(chip.getAttribute("aria-label") ?? "").replace("Remove ", ""),
		);
const remove = (address: string): void =>
	harness.click(harness.byLabel(`Remove ${address}`));
const field = (selector: string): HTMLInputElement => {
	const found = harness.query<HTMLInputElement>(selector);
	assert.ok(found);
	return found;
};
const typeInto = (name: string, text: string): void =>
	harness.type(field(`[data-address-field="${name}"] input`), text);
const add = async (name: string, address: string): Promise<void> => {
	if (!harness.query(`[data-address-field="${name}"]`))
		harness.click(harness.byText("button", name));
	typeInto(name, address);
	harness.dispatch(
		field(`[data-address-field="${name}"] input`),
		new window.FocusEvent("focusout", { bubbles: true }),
	);
	await harness.flush();
	assert.ok(addressesIn(name).includes(address));
};
const typeSubject = (text: string): void =>
	harness.type(field("[data-subject-field]"), text);
const subject = (): string => field("[data-subject-field]").value;

const loadAgain = async (): Promise<void> => {
	load({ source: original(["\\Seen"]) });
	await harness.flush();
};

describe("what a person changed, once the mail loads again", () => {
	it("stays in a reply to all, in the draft and in what is sent", async () => {
		await open();
		remove("removed@example.com");
		await add("To", "extra@example.com");
		remove("sender@example.com");
		await add("Bcc", "hidden@example.com");
		typeSubject("Dinner");

		await loadAgain();
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(stored.toAddresses, ["extra@example.com"]);
		assert.deepEqual(stored.ccAddresses, ["kept@example.com"]);
		assert.deepEqual(stored.bccAddresses, ["hidden@example.com"]);
		assert.equal(stored.subject, "Dinner");

		load({ source: original(["\\Seen", "\\Flagged"]) });
		harness.click(harness.byText("button", "Send"));
		await harness.waitFor(() => sent !== undefined, "the send went out");
		assert.deepEqual(sent?.toAddresses, ["extra@example.com"]);
		assert.deepEqual(sent?.ccAddresses, ["kept@example.com"]);
	});

	it("stays in a reply", async () => {
		await open({ mode: "reply" });
		await add("To", "extra@example.com");
		remove("sender@example.com");
		await add("Cc", "copied@example.com");
		typeSubject("Dinner");

		await loadAgain();

		assert.deepEqual(addressesIn("To"), ["extra@example.com"]);
		assert.deepEqual(addressesIn("Cc"), ["copied@example.com"]);
		assert.equal(subject(), "Dinner");
	});

	it("stays in a forward", async () => {
		await open({ mode: "forward" });
		await add("To", "extra@example.com");
		await add("Cc", "copied@example.com");
		await add("Bcc", "hidden@example.com");
		typeSubject("Dinner");

		await loadAgain();

		assert.deepEqual(addressesIn("To"), ["extra@example.com"]);
		assert.deepEqual(addressesIn("Cc"), ["copied@example.com"]);
		assert.deepEqual(addressesIn("Bcc"), ["hidden@example.com"]);
		assert.equal(subject(), "Dinner");
	});

	it("stays in a saved draft", async () => {
		await open({ draftId: nextDraft() });
		remove("removed@example.com");

		await loadAgain();

		assert.deepEqual(addressesIn("Cc"), ["kept@example.com"]);
	});

	it("stays in a saved draft that is closed and opened again", async () => {
		await open({ mode: "new", source: undefined, draftId: nextDraft() });
		remove("removed@example.com");
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(stored.ccAddresses, ["kept@example.com"]);

		load({ closed: true });
		load({ closed: false });
		await harness.wait(50);

		assert.deepEqual(addressesIn("Cc"), ["kept@example.com"]);
	});

	it("keeps an address that is half typed", async () => {
		await open();
		typeInto("To", "ext");

		await loadAgain();

		assert.equal(field('[data-address-field="To"] input').value, "ext");
	});
});

describe("what a person changed before something loaded", () => {
	it("stays when the original arrives, which fills the other fields", async () => {
		await open({ source: undefined });
		typeSubject("Dinner");

		await loadAgain();

		assert.equal(subject(), "Dinner");
		assert.deepEqual(addressesIn("To"), ["sender@example.com"]);
	});

	it("adds to the people of the original in a reply to all", async () => {
		await open({ source: undefined });
		await add("To", "extra@example.com");
		await add("Cc", "copied@example.com");
		await add("Cc", "removed@example.com");
		remove("removed@example.com");

		await loadAgain();

		assert.deepEqual(addressesIn("To"), [
			"sender@example.com",
			"extra@example.com",
		]);
		assert.deepEqual(addressesIn("Cc"), [
			"kept@example.com",
			"copied@example.com",
		]);
	});

	it("adds to the sender in a reply", async () => {
		await open({ mode: "reply", source: undefined });
		await add("To", "extra@example.com");
		await add("Cc", "copied@example.com");

		await loadAgain();

		assert.deepEqual(addressesIn("To"), [
			"sender@example.com",
			"extra@example.com",
		]);
		assert.deepEqual(addressesIn("Cc"), ["copied@example.com"]);
	});

	it("stays in a forward, which has nobody of its own", async () => {
		await open({ mode: "forward", source: undefined });
		await add("To", "extra@example.com");
		await add("Bcc", "hidden@example.com");

		await loadAgain();

		assert.deepEqual(addressesIn("To"), ["extra@example.com"]);
		assert.deepEqual(addressesIn("Bcc"), ["hidden@example.com"]);
	});

	it("does not show in Cc who was put in Bcc", async () => {
		await open({ source: undefined });
		await add("Bcc", "kept@example.com");

		await loadAgain();

		assert.deepEqual(addressesIn("Bcc"), ["kept@example.com"]);
		assert.deepEqual(addressesIn("Cc"), ["removed@example.com"]);
	});

	it("stays when the original arrives after a press on Reply all", async () => {
		await open({ mode: "reply", draftId: nextDraft(), source: undefined });
		load({ mode: "reply-all" });
		remove("removed@example.com");

		await loadAgain();

		assert.deepEqual(addressesIn("Cc"), ["kept@example.com"]);
	});

	it("stays when the account arrives, which takes only the person's own address out", async () => {
		await open({ account: undefined }, [account, otherAccount]);
		assert.ok(addressesIn("Cc").includes(account.email));
		remove("removed@example.com");

		load({ account });

		assert.deepEqual(addressesIn("Cc"), ["kept@example.com"]);
	});

	it("keeps the account that was picked", async () => {
		await open({ account: undefined }, [account, otherAccount]);
		harness.select(field("#from-account-selector"), otherAccount.email);

		load({ account });

		assert.equal(
			harness.selected(field("#from-account-selector")),
			otherAccount.email,
		);
	});
});

it("fills the fields anew when a person asks for another kind of answer", async () => {
	await open();
	remove("removed@example.com");
	typeSubject("Dinner");

	load({ mode: "forward" });
	assert.deepEqual(addressesIn("To"), []);
	assert.equal(subject(), "Fwd: Lunch");

	load({ mode: "reply-all" });
	assert.deepEqual(addressesIn("Cc"), [
		"removed@example.com",
		"kept@example.com",
	]);
});
