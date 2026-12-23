/**
 * Issue #248: a forward that is refused because nothing of the original is in
 * it is still saved. Its draft opened again without the refusal, so Send let it
 * go out without the original. So did a forward that was saved before its
 * original had loaded.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type ComposeQuoteMissingReason,
	composeQuoteMissingMessage,
} from "@remit/ui";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import type { ComposeMode } from "./ComposeProvider";
import { ComposeProvider } from "./ComposeProvider";

const DRAFT_ID = "ob-248";
const BODY_URL = "/content/msg-1/body.txt";
const ORIGINAL = "Are we still on for Thursday?";
const AUTOSAVE_MS = 2200;

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const original = (part: object) =>
	({
		message: { messageId: "msg-1" },
		envelope: {
			subject: "Scans",
			date: Date.UTC(2026, 5, 24, 9, 14),
			messageIdValue: "<m1@example.com>",
			from: [{ normalizedEmail: "dana@example.com", displayName: "Dana" }],
			replyTo: [],
			to: [{ normalizedEmail: "me@example.com" }],
			cc: [],
		},
		references: [],
		bodyParts: [{ isMultipart: false, ...part }],
	}) as unknown as RemitImapDescribeMessageResponse;

const withText = original({
	mediaType: "TEXT",
	mediaSubtype: "PLAIN",
	contentUrl: BODY_URL,
});
const withoutText = original({
	mediaType: "IMAGE",
	mediaSubtype: "JPEG",
	disposition: "attachment",
	contentUrl: "/content/msg-1/2.jpg",
});

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
// The rich editor measures its caret, which jsdom does not do.
Range.prototype.getBoundingClientRect = () =>
	document.body.getBoundingClientRect();

const rootRoute = createRootRoute();
const mailboxRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/mail/$mailboxId",
	validateSearch: (search: Record<string, unknown>) => search,
});

const testRouter = (): AnyRouter =>
	createRouter({
		routeTree: rootRoute.addChildren([mailboxRoute]),
		history: createMemoryHistory({ initialEntries: ["/mail/mbx-1"] }),
	}) as unknown as AnyRouter;

type Answer = "arrives" | "never" | "fails" | "refuses";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
/** The draft as the server has it. */
let stored: Record<string, unknown>;
let originalText: string;
/** What the server does when asked for the original, for its text and for a send. */
let answers: { describe: Answer; body: Answer; send: Answer };

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	globalThis.__REMIT_CONFIG__ = undefined;
});

const dom = (): DomHarness => {
	if (!harness) throw new Error("nothing is mounted");
	return harness;
};

const serve = (text = ORIGINAL): void => {
	originalText = text;
	answers = { describe: "arrives", body: "arrives", send: "arrives" };
	stored = {
		outboxMessageId: DRAFT_ID,
		accountId: account.accountId,
		fromAddress: account.email,
		attachments: [],
		references: [],
		status: "draft",
	};
	const answer = (as: Answer, arrived: () => unknown) => {
		if (as === "never") return new Promise(() => {});
		if (as === "fails") return httpError(404);
		return as === "refuses" ? httpError(409) : arrived();
	};
	http = mockFetch((call) => {
		if (call.path === BODY_URL)
			return answer(
				answers.body,
				() =>
					new Response(originalText, {
						headers: { "content-type": "text/plain" },
					}),
			);
		if (call.path.endsWith("/messages/msg-1"))
			return answer(answers.describe, () => withText);
		if (call.path.endsWith("/send")) return answer(answers.send, () => stored);
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.method === "PATCH" || call.path.endsWith("/outbox"))
			stored = { ...stored, ...call.body };
		return stored;
	});
};

interface Opening {
	mode: ComposeMode;
	sourceMessage?: RemitImapDescribeMessageResponse;
	sourceMessageId?: string;
	outboxMessageId?: string;
}

/** Drafts opens a draft as a message of its own: it knows no original. */
const FROM_DRAFTS: Opening = { mode: "new", outboxMessageId: DRAFT_ID };

const Opened = ({ outboxMessageId, ...opening }: Opening) => {
	const [draftId, setDraftId] = useState(outboxMessageId);
	return createElement(ComposeForm, {
		...opening,
		account,
		outboxMessageId: draftId,
		onDraftCreated: setDraftId,
		onClose: () => {},
	});
};

const open = async (opening: Opening): Promise<void> => {
	harness?.close();
	if (http) http.calls.length = 0;
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: testRouter(),
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(Opened, opening),
			),
		}),
	);
	await dom().waitFor(
		() => dom().query("[contenteditable], textarea") !== null,
		"the editor is on screen",
		10_000,
	);
	await dom().wait(100);
};

const writes = () =>
	(http?.calls ?? []).filter(
		({ method, path }) =>
			(method === "PATCH" || method === "POST") && !path.endsWith("/send"),
	);

const saved = async (): Promise<void> => {
	const before = writes().length;
	await dom().waitFor(
		() => writes().length > before,
		"the draft is saved",
		10_000,
	);
	await dom().flush();
};

const write = async (mode: "rich" | "plain"): Promise<void> => {
	const to = dom().query<HTMLInputElement>("#address-field-To");
	assert.ok(to);
	dom().type(to, "bob@example.com");
	const { KeyboardEvent: Key } = dom().window as unknown as {
		KeyboardEvent: typeof KeyboardEvent;
	};
	dom().dispatch(to, new Key("keydown", { key: "Enter", bubbles: true }));
	await dom().flush();
	if (mode === "plain") {
		dom().click(dom().query('button[title="Plain text"]') as HTMLElement);
		await dom().waitFor(() => dom().query("textarea") !== null);
		dom().type(
			dom().query("textarea") as HTMLTextAreaElement,
			"Have a look.\n5 < 6",
		);
	}
	await saved();
};

const sends = () => http?.to("/send").length;

const pressSend = async (): Promise<void> => {
	const button = dom().byText("button", "Send");
	assert.ok(button);
	dom().click(button);
	await dom().wait(100);
};

const assertRefused = async (
	reason: ComposeQuoteMissingReason,
): Promise<void> => {
	const words = composeQuoteMissingMessage("forward", reason);
	assert.equal(
		dom().query("[data-testid=compose-quote-missing]")?.textContent,
		words,
	);
	await pressSend();
	assert.equal(sends(), 0, "the forward left without the original");
	assert.equal(
		dom().text().split(words).length - 1,
		2,
		"Send did not refuse with the words of the alert",
	);
};

const subject = () =>
	dom().query<HTMLInputElement>("[data-subject-field]") as HTMLInputElement;

/** More than the limit of the app holds. */
const tooLarge = "All the best.\n".repeat(600_000);

const REFUSED = [
	["attachments-only", withoutText, ORIGINAL],
	["too-large", withText, tooLarge],
] as const;

describe("a refused forward opened again (#248)", () => {
	for (const [reason, sourceMessage, text] of REFUSED) {
		it(`stays refused from Drafts, as it was saved: ${reason}`, async () => {
			serve(text);
			await open({ mode: "forward", sourceMessage });
			await write("plain");
			await assertRefused(reason);

			await open(FROM_DRAFTS);
			assert.equal(
				dom().query<HTMLTextAreaElement>("textarea")?.value,
				"Have a look.\n5 < 6",
			);
			assert.match(dom().text(), /bob@example\.com/);
			assert.equal(subject().value, "Fwd: Scans");
			await assertRefused(reason);
			await dom().wait(AUTOSAVE_MS);
			assert.deepEqual(writes(), [], "opening the draft changed it");
		});
	}

	it("stays refused after an edit, with formatted text", async () => {
		serve();
		await open({ mode: "forward", sourceMessage: withoutText });
		await write("rich");

		await open(FROM_DRAFTS);
		assert.ok(dom().query("[contenteditable]"), "it opened as plain text");
		dom().type(subject(), "Fwd: Scans of May");
		await saved();

		await open(FROM_DRAFTS);
		assert.equal(subject().value, "Fwd: Scans of May");
		await assertRefused("attachments-only");
	});

	it("takes the original in where it fits now, and goes out with it", async () => {
		globalThis.__REMIT_CONFIG__ = { quoteMaxBytes: 10 };
		serve();
		const forward: Opening = { mode: "forward", sourceMessage: withText };
		await open(forward);
		await write("plain");

		const again: Opening = { ...forward, outboxMessageId: DRAFT_ID };
		await open(again);
		await assertRefused("too-large");

		globalThis.__REMIT_CONFIG__ = undefined;
		await open(again);
		await pressSend();
		assert.equal(sends(), 1);
		assert.equal(String(stored.textBody).split(ORIGINAL).length - 1, 1);
		assert.match(String(stored.textBody), /^Have a look\./);
		assert.equal(stored.htmlBody, "", "a plain mail went out with HTML");
	});

	it("sends a saved forward that holds the original, with one copy of it", async () => {
		serve();
		const forward: Opening = { mode: "forward", sourceMessage: withText };
		await open(forward);
		await write("rich");

		for (const opening of [
			FROM_DRAFTS,
			{ ...forward, outboxMessageId: DRAFT_ID },
		]) {
			await open(opening);
			assert.equal(dom().query("[data-testid=compose-quote-missing]"), null);
			await pressSend();
			assert.equal(sends(), 1);
			assert.equal(String(stored.textBody).split(ORIGINAL).length - 1, 1);
			assert.equal(String(stored.htmlBody).split(ORIGINAL).length - 1, 1);
		}
	});
});

describe("a forward saved before its original had loaded, opened from Drafts", () => {
	const copies = () => String(stored.textBody).split(ORIGINAL).length - 1;
	const saveEarly = async (
		waitingFor: "describe" | "body",
		mode: "rich" | "plain",
	): Promise<void> => {
		serve();
		answers[waitingFor] = "never";
		await open({
			mode: "forward",
			sourceMessageId: "msg-1",
			sourceMessage: waitingFor === "body" ? withText : undefined,
		});
		await write(mode);
		assert.equal(copies(), 0);
	};

	for (const [waitingFor, mode] of [
		["body", "plain"],
		["describe", "rich"],
	] as const) {
		it(`waits for the original and goes out with it: ${waitingFor}, ${mode}`, async () => {
			await saveEarly(waitingFor, mode);

			await open(FROM_DRAFTS);
			await pressSend();
			assert.equal(sends(), 0, "it left before its original arrived");
			assert.match(dom().text(), /Loading the message you're quoting/);

			answers[waitingFor] = "arrives";
			await open(FROM_DRAFTS);
			assert.match(dom().text(), /bob@example\.com/);
			await pressSend();
			assert.equal(sends(), 1);
			assert.equal(copies(), 1);
			assert.doesNotMatch(String(stored.htmlBody), /data-forward-of/);
		});
	}

	it("says so when the original doesn't load, and asks for it again next time", async () => {
		await saveEarly("body", "plain");
		answers.describe = "fails";
		for (let opened = 0; opened < 2; opened += 1) {
			await open(FROM_DRAFTS);
			assert.ok(dom().query("[data-testid=compose-quote-failed]"));
		}
		await dom().wait(AUTOSAVE_MS);
		assert.deepEqual(writes(), [], "opening the draft changed it");

		answers.describe = "arrives";
		answers.body = "arrives";
		const again = dom().byText("button", "Try again");
		assert.ok(again);
		dom().click(again);
		await dom().waitFor(
			() => dom().query("[data-testid=compose-quote-failed]") === null,
		);
		await dom().wait(100);
		await pressSend();
		assert.equal(sends(), 1);
		assert.equal(copies(), 1);
	});

	it("goes out as written when the person sends it without the original", async () => {
		await saveEarly("body", "plain");
		answers.describe = "fails";
		await open(FROM_DRAFTS);
		await pressSend();
		assert.equal(sends(), 1);
		assert.equal(stored.textBody, "Have a look.\n5 < 6");
		await dom().wait(AUTOSAVE_MS);
		assert.equal(stored.htmlBody, "", "a plain mail went out with HTML");
	});

	it("still asks for the original after a send that failed", async () => {
		await saveEarly("body", "plain");
		answers = { describe: "fails", body: "arrives", send: "refuses" };
		await open(FROM_DRAFTS);
		await pressSend();
		assert.equal(sends(), 1);
		await dom().wait(AUTOSAVE_MS);

		answers = { describe: "arrives", body: "arrives", send: "arrives" };
		await open(FROM_DRAFTS);
		await pressSend();
		assert.equal(sends(), 1);
		assert.equal(copies(), 1);
	});
});
