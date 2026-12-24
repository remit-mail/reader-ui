/**
 * Issue #248: a forward that is refused because nothing of the original is in
 * it is still saved. Its draft opened again without the refusal, so Send let it
 * go out without the original. So did a forward that was saved before its
 * original had loaded. The draft now holds which mail it misses, and the server
 * refuses to send it until the original is in it or the person leaves it out.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import { composeQuoteMissingMessage } from "@remit/ui";
import { onlineManager } from "@tanstack/react-query";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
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

const mailWith = (...parts: object[]) =>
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
		bodyParts: parts.map((part) => ({ isMultipart: false, ...part })),
	}) as unknown as RemitImapDescribeMessageResponse;

const withText = mailWith({
	mediaType: "TEXT",
	mediaSubtype: "PLAIN",
	contentUrl: BODY_URL,
});
const withoutText = mailWith({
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
let original: { message: RemitImapDescribeMessageResponse; text: string };
/** The drafts the server took for sending, as they were. */
let sent: Record<string, unknown>[] = [];
/** What the server does when asked for the original, for its text and for a send. */
let answers: { describe: Answer; body: Answer; send: Answer };

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	globalThis.__REMIT_CONFIG__ = undefined;
	onlineManager.setOnline(true);
});

const dom = (): DomHarness => {
	if (!harness) throw new Error("nothing is mounted");
	return harness;
};

const serve = (message = withText, text = ORIGINAL): void => {
	original = { message, text };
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
					new Response(original.text, {
						headers: { "content-type": "text/plain" },
					}),
			);
		if (call.path.endsWith("/messages/msg-1"))
			return answer(answers.describe, () => original.message);
		if (call.path.endsWith("/send")) {
			const goesWithout = call.url.includes("withoutOriginal=true");
			if (stored.missingOriginalId && !goesWithout)
				return Response.json(
					{ code: "forward_original_missing", message: "Not sent." },
					{ status: 400 },
				);
			return answer(answers.send, () => {
				sent.push(stored);
				return stored;
			});
		}
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.method === "PATCH" || call.path.endsWith("/outbox"))
			stored = {
				...stored,
				...call.body,
				missingOriginalId:
					call.body?.missingOriginalId === undefined
						? stored.missingOriginalId
						: (call.body.missingOriginalId ?? undefined),
			};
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

let changeMode: (mode: ComposeMode) => void;
const closeRequestRef: {
	current: (() => Promise<boolean | undefined>) | null;
} = { current: null };

const Opened = ({ outboxMessageId, mode: opensAs, ...opening }: Opening) => {
	const [draftId, setDraftId] = useState(outboxMessageId);
	const [mode, setMode] = useState(opensAs);
	changeMode = setMode;
	return createElement(ComposeForm, {
		...opening,
		mode,
		account,
		outboxMessageId: draftId,
		onDraftCreated: setDraftId,
		closeRequestRef,
		onClose: () => {},
	});
};

const open = async (opening: Opening): Promise<void> => {
	harness?.close();
	if (http) http.calls.length = 0;
	sent = [];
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
	reason: "attachments-only" | "too-large",
): Promise<void> => {
	const words = composeQuoteMissingMessage("forward", reason);
	const alert = dom().query("[data-testid=compose-quote-missing]");
	assert.equal(alert?.querySelector("p")?.textContent, words);
	await pressSend();
	assert.equal(sends(), 0, "the forward left without the original");
	assert.equal(
		dom().text().split(words).length - 1,
		2,
		"Send did not refuse with the words of the alert",
	);
};

/** How often the original is in the one mail that went out. */
const copiesSent = (column: "textBody" | "htmlBody" = "textBody"): number => {
	assert.equal(sent.length, 1, "no mail went out");
	assert.equal(sent[0].missingOriginalId, undefined, "it still misses one");
	return String(sent[0][column]).split(ORIGINAL).length - 1;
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
			serve(sourceMessage, text);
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
		serve(withoutText);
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

	for (const [place, opening] of [
		["from Drafts", FROM_DRAFTS],
		[
			"next to its original",
			{ mode: "forward", sourceMessage: withText, outboxMessageId: DRAFT_ID },
		],
	] as const) {
		it(`takes the original in where it fits now, ${place}`, async () => {
			globalThis.__REMIT_CONFIG__ = { quoteMaxBytes: 10 };
			serve();
			await open({ mode: "forward", sourceMessage: withText });
			await write("plain");

			await open(opening);
			await assertRefused("too-large");

			globalThis.__REMIT_CONFIG__ = undefined;
			await open(opening);
			await pressSend();
			assert.equal(copiesSent(), 1);
			assert.match(String(sent[0].textBody), /^Have a look\./);
			assert.equal(sent[0].htmlBody, "", "a plain mail went out with HTML");
		});
	}

	it("goes out as a reply once the person makes it one", async () => {
		serve(withoutText);
		await open({ mode: "forward", sourceMessage: withoutText });
		await write("plain");

		await open({
			mode: "forward",
			sourceMessage: withoutText,
			outboxMessageId: DRAFT_ID,
		});
		act(() => changeMode("reply"));
		await pressSend();
		assert.equal(sent.length, 1);
		assert.equal(sent[0].missingOriginalId, undefined);
		assert.match(String(sent[0].textBody), /^Have a look\./);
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
			assert.equal(copiesSent(), 1);
			assert.equal(copiesSent("htmlBody"), 1);
		}
	});
});

describe("a forward saved before its original had loaded, opened from Drafts", () => {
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
		assert.doesNotMatch(String(stored.textBody), /Thursday/);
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
			assert.equal(copiesSent(), 1);
		});
	}

	for (const [failedOver, mode] of [
		["body", "plain"],
		["describe", "rich"],
	] as const) {
		it(`leaves a failed mail in the Outbox until it is changed: ${mode}`, async () => {
			await saveEarly(failedOver, mode);
			answers[failedOver] = "arrives";
			stored.status = "failed";

			await open(FROM_DRAFTS);
			await dom().wait(AUTOSAVE_MS);
			assert.equal(await closeRequestRef.current?.(), true);
			assert.deepEqual(writes(), [], "looking at the mail changed it");

			dom().type(subject(), "Fwd: Scans of May");
			await saved();
			assert.match(String(stored.textBody), new RegExp(ORIGINAL));
			assert.equal(stored.missingOriginalId, undefined);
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
		assert.equal(copiesSent(), 1);
	});

	it("goes out as written when the person sends it without the original", async () => {
		await saveEarly("body", "plain");
		answers.describe = "fails";
		await open(FROM_DRAFTS);
		await pressSend();
		assert.equal(sent.length, 1);
		assert.equal(sent[0].missingOriginalId, "msg-1");
		assert.equal(sent[0].textBody, "Have a look.\n5 < 6");
		assert.equal(sent[0].htmlBody, "", "a plain mail went out with HTML");
		assert.deepEqual(sent[0].toAddresses, ["bob@example.com"]);
	});

	it("waits for the original while the tab is offline", async () => {
		await saveEarly("body", "plain");
		answers.body = "arrives";
		onlineManager.setOnline(false);
		await open({
			mode: "forward",
			sourceMessage: withText,
			sourceMessageId: "msg-1",
		});
		const to = dom().query<HTMLInputElement>("#address-field-To");
		assert.ok(to);
		dom().type(to, "bob@example.com");
		await pressSend();
		assert.match(dom().text(), /Loading the message you're quoting/);
		onlineManager.setOnline(true);
		await dom().wait(200);
		assert.equal(sent.length, 0, "it left once the tab was online again");
	});

	it("passes on who wrote it and when for a mail without any text", async () => {
		serve(withText, "");
		await open({ mode: "forward", sourceMessage: withText });
		await write("plain");
		await pressSend();
		assert.equal(sent.length, 1);
		assert.match(String(sent[0].textBody), /^From: Dana <dana@example\.com>$/m);
	});

	it("still asks for the original after a send that failed", async () => {
		await saveEarly("body", "plain");
		answers = { describe: "fails", body: "arrives", send: "refuses" };
		await open(FROM_DRAFTS);
		await pressSend();
		assert.equal(sends(), 1);
		assert.equal(sent.length, 0);

		answers = { describe: "arrives", body: "arrives", send: "arrives" };
		await open(FROM_DRAFTS);
		await pressSend();
		assert.equal(copiesSent(), 1);
	});
});

const html = {
	mediaType: "TEXT",
	mediaSubtype: "HTML",
	partPath: "1",
	contentUrl: BODY_URL,
};
const plan = {
	mediaType: "APPLICATION",
	mediaSubtype: "PDF",
	partPath: "2",
	disposition: "attachment",
	dispositionFilename: "plan.pdf",
	contentUrl: "/content/msg-1/2",
};
const boat = {
	mediaType: "IMAGE",
	mediaSubtype: "PNG",
	partPath: "3",
	disposition: "inline",
	dispositionFilename: "image001.png",
	contentId: "<boat@example.com>",
	contentUrl: "/content/msg-1/3",
};
const TEXT = `<p>${ORIGINAL}</p>`;
const PICTURE = '<img src="cid:boat@example.com">';

const leftBehind = () =>
	dom().query("[data-testid=compose-left-behind]")?.textContent ?? "";

describe("a forward that leaves something of its original behind", () => {
	for (const [name, sourceMessage, text, words] of [
		[
			"a file",
			mailWith({ ...html, mediaSubtype: "PLAIN" }, plan),
			ORIGINAL,
			"plan.pdf",
		],
		[
			"a pasted picture",
			mailWith(html, boat),
			TEXT + PICTURE,
			"a picture in the text",
		],
		[
			"a file and a picture",
			mailWith(html, plan, boat),
			TEXT + PICTURE,
			"plan.pdf and a picture in the text",
		],
	] as const) {
		it(`says so before Send, and once more from Drafts: ${name}`, async () => {
			serve(sourceMessage, text);
			const forward: Opening = { mode: "forward", sourceMessage };
			await open(forward);
			const says = `Not included in this forward${words}Only the text`;
			assert.ok(leftBehind().startsWith(says), leftBehind());
			await write("rich");

			await open({ ...forward, outboxMessageId: DRAFT_ID });
			assert.ok(leftBehind().startsWith(says), leftBehind());

			await open(FROM_DRAFTS);
			assert.match(leftBehind(), /only go along if they are attached here/);
			await pressSend();
			assert.equal(copiesSent(), 1, "the notice stopped Send");
		});
	}

	it("no longer lists a file attached by hand, but a pasted picture proves nothing", async () => {
		const screenshot = {
			...plan,
			partPath: "4",
			dispositionFilename: "image.png",
		};
		const sourceMessage = mailWith(html, plan, boat, screenshot);
		serve(sourceMessage, TEXT + PICTURE);
		stored.attachments = ["plan.pdf", "image.png"].map((filename) => ({
			outboxAttachmentId: filename,
			filename,
			contentType: "application/octet-stream",
			sizeBytes: 4,
			state: "Stored",
		}));
		await open({ mode: "forward", sourceMessage, outboxMessageId: DRAFT_ID });
		assert.match(
			leftBehind(),
			/^Not included in this forwardimage\.png and a picture in/,
		);
	});

	it("refuses a mail that is only a picture, also from Drafts", async () => {
		const sourceMessage = mailWith(html, boat);
		serve(sourceMessage, `<div>&nbsp;${PICTURE}</div>`);
		await open({ mode: "forward", sourceMessage });
		await write("plain");
		for (const opening of [undefined, FROM_DRAFTS]) {
			if (opening) await open(opening);
			assert.match(
				dom().query("[data-testid=compose-quote-missing]")?.textContent ?? "",
				/Not included: a picture in the text\.$/,
			);
			await assertRefused("attachments-only");
		}
	});

	it("says nothing about a mail without files", async () => {
		const sourceMessage = mailWith(html);
		serve(sourceMessage, TEXT);
		await open({ mode: "forward", sourceMessage });
		assert.match(dom().text(), /Dana wrote/);
		assert.equal(leftBehind(), "");
	});

	it("says nothing in a reply, also to a forward and from Drafts", async () => {
		const sourceMessage = mailWith(html, plan, boat);
		serve(
			sourceMessage,
			`<p>---------- Forwarded message ----------</p>${TEXT}${PICTURE}`,
		);
		const reply: Opening = { mode: "reply", sourceMessage };
		await open(reply);
		assert.equal(leftBehind(), "");
		await write("rich");
		assert.match(String(stored.textBody), /Forwarded message/);
		await open(FROM_DRAFTS);
		assert.equal(leftBehind(), "");
	});
});
